// Memeriksa hasil: cetak durasi, ukuran gambar, fps, codec, dan keluarkan bingkai pada detik tertentu jadi PNG.
// Pemakaian: swift intip.swift <video.mp4> <folder-keluaran> <detik> [detik ...]
import AVFoundation
import Foundation
import ImageIO
import UniformTypeIdentifiers

let arg = CommandLine.arguments
let berkas = URL(fileURLWithPath: arg[1])
let folder = URL(fileURLWithPath: arg[2], isDirectory: true)
try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
let aset = AVURLAsset(url: berkas)

func sandi(_ kode: FourCharCode) -> String {
    String(bytes: [24, 16, 8, 0].map { UInt8((kode >> $0) & 0xff) }, encoding: .ascii) ?? "?"
}

let tunggu = DispatchSemaphore(value: 0)
Task {
    do {
        let durasi = try await aset.load(.duration).seconds
        let ukuran = try berkas.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        print(String(format: "%@: %.2f detik, %.1f MB", berkas.lastPathComponent, durasi, Double(ukuran) / 1_048_576))
        for trek in try await aset.load(.tracks) {
            let format = try await trek.load(.formatDescriptions)
            let jenis = format.first.map { sandi(CMFormatDescriptionGetMediaSubType($0)) } ?? "?"
            if trek.mediaType == .video {
                let besar = try await trek.load(.naturalSize)
                let fps = try await trek.load(.nominalFrameRate)
                print("  video \(jenis) \(Int(besar.width))x\(Int(besar.height)) \(fps) fps")
            } else {
                print("  \(trek.mediaType.rawValue) \(jenis)")
            }
        }
        let pembuat = AVAssetImageGenerator(asset: aset)
        pembuat.requestedTimeToleranceBefore = .zero
        pembuat.requestedTimeToleranceAfter = .zero
        for teks in arg.dropFirst(3) {
            let gambar = try await pembuat.image(at: CMTime(seconds: Double(teks)!, preferredTimescale: 600)).image
            let tujuan = folder.appendingPathComponent("t\(teks).png")
            let d = CGImageDestinationCreateWithURL(tujuan as CFURL, UTType.png.identifier as CFString, 1, nil)!
            CGImageDestinationAddImage(d, gambar, nil)
            CGImageDestinationFinalize(d)
        }
    } catch {
        print("GAGAL: \(error)")
        exit(1)
    }
    tunggu.signal()
}
tunggu.wait()
