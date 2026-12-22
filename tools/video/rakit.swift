// Merakit MP4 (H.264 + AAC) dari daftar gambar dan satu berkas WAV memakai AVFoundation. Tanpa ffmpeg.
// Pemakaian: swift rakit.swift <daftar.json>   (dibuat oleh susun.mjs)
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO

struct Bingkai: Decodable { let file: String; let n: Int }
struct Daftar: Decodable { let fps: Int32; let lebar: Int; let tinggi: Int; let bingkai: [Bingkai]; let suara: String; let keluar: String; let kanal: Int?; let bitrate: Int? }

func gagal(_ pesan: String) -> Never {
    FileHandle.standardError.write("GAGAL: \(pesan)\n".data(using: .utf8)!)
    exit(1)
}

let d = try JSONDecoder().decode(Daftar.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
// Ditulis dulu di folder sementara (AVFoundation meninggalkan berkas bantu di sebelahnya), lalu dipindah.
let tujuan = URL(fileURLWithPath: d.keluar)
let keluar = URL(fileURLWithPath: CommandLine.arguments[1]).deletingLastPathComponent().appendingPathComponent("rakit-" + tujuan.lastPathComponent)
try? FileManager.default.removeItem(at: keluar)
let penulis = try AVAssetWriter(outputURL: keluar, fileType: .mp4)
penulis.shouldOptimizeForNetworkUse = true

let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: d.lebar,
    AVVideoHeightKey: d.tinggi,
    AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: d.bitrate ?? 4_500_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: 60,
        AVVideoExpectedSourceFrameRateKey: d.fps,
    ],
])
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: d.lebar,
    kCVPixelBufferHeightKey as String: d.tinggi,
])
let audio = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: d.kanal ?? 1, AVEncoderBitRateKey: 96000 * (d.kanal ?? 1),
])
video.expectsMediaDataInRealTime = false
audio.expectsMediaDataInRealTime = false
penulis.add(video)
penulis.add(audio)

let asetSuara = AVURLAsset(url: URL(fileURLWithPath: d.suara))
let pembaca = try AVAssetReader(asset: asetSuara)
let semaforTrek = DispatchSemaphore(value: 0)
var trekSuara: [AVAssetTrack] = []
asetSuara.loadTracks(withMediaType: .audio) { trek, _ in trekSuara = trek ?? []; semaforTrek.signal() }
semaforTrek.wait()
let keluaranSuara = AVAssetReaderTrackOutput(track: trekSuara[0], outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM])
pembaca.add(keluaranSuara)

guard penulis.startWriting(), pembaca.startReading() else { gagal("tidak bisa mulai menulis: \(String(describing: penulis.error))") }
penulis.startSession(atSourceTime: .zero)

/// Gambar JPEG menjadi pixel buffer.
func buffer(_ file: String) -> CVPixelBuffer {
    guard let sumber = CGImageSourceCreateWithURL(URL(fileURLWithPath: file) as CFURL, nil),
          let gambar = CGImageSourceCreateImageAtIndex(sumber, 0, nil) else { gagal("gambar tidak terbaca: \(file)") }
    var hasil: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &hasil)
    guard let pb = hasil else { gagal("tidak ada pixel buffer") }
    CVPixelBufferLockBaseAddress(pb, [])
    let konteks = CGContext(
        data: CVPixelBufferGetBaseAddress(pb), width: d.lebar, height: d.tinggi, bitsPerComponent: 8,
        bytesPerRow: CVPixelBufferGetBytesPerRow(pb), space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    konteks.draw(gambar, in: CGRect(x: 0, y: 0, width: d.lebar, height: d.tinggi))
    CVPixelBufferUnlockBaseAddress(pb, [])
    return pb
}

let grup = DispatchGroup()
var indeks = 0, ulang = 0
var nomor: Int64 = 0
var sekarang: CVPixelBuffer?
grup.enter()
video.requestMediaDataWhenReady(on: DispatchQueue(label: "video")) {
    while video.isReadyForMoreMediaData {
        if indeks >= d.bingkai.count {
            video.markAsFinished()
            grup.leave()
            return
        }
        autoreleasepool {
            if ulang == 0 { sekarang = buffer(d.bingkai[indeks].file) }
            if !adaptor.append(sekarang!, withPresentationTime: CMTime(value: nomor, timescale: d.fps)) {
                gagal("bingkai \(nomor): \(String(describing: penulis.error))")
            }
            nomor += 1
            ulang += 1
            if ulang >= d.bingkai[indeks].n { ulang = 0; indeks += 1 }
        }
    }
}
grup.enter()
audio.requestMediaDataWhenReady(on: DispatchQueue(label: "audio")) {
    while audio.isReadyForMoreMediaData {
        guard let contoh = keluaranSuara.copyNextSampleBuffer() else {
            audio.markAsFinished()
            grup.leave()
            return
        }
        audio.append(contoh)
    }
}
grup.wait()
penulis.endSession(atSourceTime: CMTime(value: nomor, timescale: d.fps))
let selesai = DispatchSemaphore(value: 0)
penulis.finishWriting { selesai.signal() }
selesai.wait()
if penulis.status != .completed { gagal(String(describing: penulis.error)) }
try? FileManager.default.removeItem(at: tujuan)
try FileManager.default.moveItem(at: keluar, to: tujuan)
print("jadi: \(d.keluar) (\(nomor) bingkai)")
