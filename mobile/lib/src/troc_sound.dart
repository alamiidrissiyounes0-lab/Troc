import 'dart:math' as math;
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';

/// Original, locally synthesized TROC interaction sounds.
/// No remote audio, background music, cultural clichés or network dependency.
enum TrocSoundCue { tap, accept, complete, error }

abstract final class TrocSound {
  static final AudioPlayer _player = AudioPlayer();
  static bool enabled = true;
  static bool _configured = false;

  static Future<void> play(TrocSoundCue cue) async {
    if (!enabled) return;
    try {
      if (!_configured) {
        await _player.setReleaseMode(ReleaseMode.stop);
        _configured = true;
      }
      await _player.play(
        BytesSource(_waveform(cue), mimeType: 'audio/wav'),
        volume: cue == TrocSoundCue.tap ? .16 : .22,
      );
    } catch (_) {
      // Audio is an enhancement: never block navigation or an exchange action.
    }
  }

  static Uint8List _waveform(TrocSoundCue cue) {
    final parts = <List<double>>[];
    switch (cue) {
      case TrocSoundCue.tap:
        parts.add(_tone(980, 72, .20, 38));
      case TrocSoundCue.accept:
        parts.add(_tone(620, 115, .17, 15));
        parts.add(List<double>.filled(28 * 22050 ~/ 1000, 0));
        parts.add(_tone(830, 155, .15, 12));
      case TrocSoundCue.complete:
        for (final frequency in [440, 554, 659, 880]) {
          parts.add(_tone(frequency, 105, .15, 14));
        }
      case TrocSoundCue.error:
        parts.add(_tone(310, 125, .16, 15));
        parts.add(List<double>.filled(24 * 22050 ~/ 1000, 0));
        parts.add(_tone(260, 145, .14, 14));
    }
    final samples = parts.expand((part) => part).toList(growable: false);
    const sampleRate = 22050;
    final dataLength = samples.length * 2;
    final bytes = Uint8List(44 + dataLength);
    final header = ByteData.sublistView(bytes);
    void ascii(int offset, String value) {
      for (var i = 0; i < value.length; i++) {
        bytes[offset + i] = value.codeUnitAt(i);
      }
    }
    ascii(0, 'RIFF');
    header.setUint32(4, 36 + dataLength, Endian.little);
    ascii(8, 'WAVE');
    ascii(12, 'fmt ');
    header.setUint32(16, 16, Endian.little);
    header.setUint16(20, 1, Endian.little);
    header.setUint16(22, 1, Endian.little);
    header.setUint32(24, sampleRate, Endian.little);
    header.setUint32(28, sampleRate * 2, Endian.little);
    header.setUint16(32, 2, Endian.little);
    header.setUint16(34, 16, Endian.little);
    ascii(36, 'data');
    header.setUint32(40, dataLength, Endian.little);
    for (var i = 0; i < samples.length; i++) {
      final sample = (samples[i].clamp(-1.0, 1.0) * 32767).round();
      header.setInt16(44 + i * 2, sample, Endian.little);
    }
    return bytes;
  }

  static List<double> _tone(int frequency, int milliseconds, double amplitude, double decay) {
    const sampleRate = 22050;
    final count = sampleRate * milliseconds ~/ 1000;
    return List<double>.generate(count, (index) {
      final time = index / sampleRate;
      final attack = (time / .008).clamp(0.0, 1.0);
      final envelope = math.exp(-decay * time) * attack;
      final fundamental = math.sin(2 * math.pi * frequency * time);
      final overtone = .16 * math.sin(2 * math.pi * frequency * 2.01 * time);
      return amplitude * envelope * (fundamental + overtone);
    }, growable: false);
  }
}
