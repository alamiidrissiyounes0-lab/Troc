import 'dart:math' as math;
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Original, locally synthesized TROC interaction sounds.
/// No remote audio, background music, cultural clichés or network dependency.
enum TrocSoundCue { launch, tap, imageTap, notification, swapMatch, accept, complete, error }

abstract final class TrocSound {
  static final AudioPlayer _player = AudioPlayer();
  static const FlutterSecureStorage _preferences = FlutterSecureStorage();
  static bool enabled = true;
  static bool imageTapEnabled = true;
  static bool notificationsEnabled = true;
  static bool swapEnabled = true;
  static bool launchEnabled = true;
  static bool ambienceEnabled = true;
  static bool _configured = false;

  /// Restore independent sound preferences before the app starts.
  static Future<void> loadSettings() async {
    try {
      enabled = (await _preferences.read(key: 'sound.enabled')) != 'false';
      imageTapEnabled = (await _preferences.read(key: 'sound.imageTap')) != 'false';
      notificationsEnabled = (await _preferences.read(key: 'sound.notifications')) != 'false';
      swapEnabled = (await _preferences.read(key: 'sound.swap')) != 'false';
      launchEnabled = (await _preferences.read(key: 'sound.launch')) != 'false';
      ambienceEnabled = (await _preferences.read(key: 'sound.ambience')) != 'false';
    } catch (_) {
      // Keep safe defaults if secure preferences are temporarily unavailable.
    }
  }

  /// Persist all sound switches together so a restart never partially resets them.
  static Future<void> saveSettings() async {
    try {
      await _preferences.write(key: 'sound.enabled', value: enabled.toString());
      await _preferences.write(key: 'sound.imageTap', value: imageTapEnabled.toString());
      await _preferences.write(key: 'sound.notifications', value: notificationsEnabled.toString());
      await _preferences.write(key: 'sound.swap', value: swapEnabled.toString());
      await _preferences.write(key: 'sound.launch', value: launchEnabled.toString());
      await _preferences.write(key: 'sound.ambience', value: ambienceEnabled.toString());
    } catch (_) {
      // A storage failure must never interrupt a listing or exchange action.
    }
  }

  static Future<void> play(TrocSoundCue cue) async {
    if (!enabled) return;
    if (cue == TrocSoundCue.imageTap && !imageTapEnabled) return;
    if (cue == TrocSoundCue.notification && !notificationsEnabled) return;
    if (cue == TrocSoundCue.swapMatch && !swapEnabled) return;
    if (cue == TrocSoundCue.launch && !launchEnabled && !ambienceEnabled) return;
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
    final parts = switch (cue) {
      TrocSoundCue.launch => <List<double>>[
        if (ambienceEnabled) _urbanAmbience(),
        if (launchEnabled) ...[
          _tone(392, 180, .11, 7),
          List<double>.filled(45 * 22050 ~/ 1000, 0),
          _tone(523, 210, .10, 6),
          List<double>.filled(35 * 22050 ~/ 1000, 0),
          _tone(659, 260, .09, 5),
        ],
      ],
      TrocSoundCue.tap => <List<double>>[_tone(980, 72, .20, 38)],
      TrocSoundCue.imageTap => <List<double>>[_tone(1240, 58, .12, 54)],
      TrocSoundCue.notification => <List<double>>[
        _tone(740, 105, .16, 20),
        List<double>.filled(32 * 22050 ~/ 1000, 0),
        _tone(988, 155, .15, 16),
        List<double>.filled(28 * 22050 ~/ 1000, 0),
        _tone(1175, 175, .13, 14),
      ],
      TrocSoundCue.swapMatch => <List<double>>[
        _tone(587, 100, .13, 12),
        List<double>.filled(26 * 22050 ~/ 1000, 0),
        _tone(740, 125, .12, 10),
        List<double>.filled(24 * 22050 ~/ 1000, 0),
        _tone(880, 165, .11, 9),
      ],
      TrocSoundCue.accept => <List<double>>[
        _tone(620, 115, .17, 15),
        List<double>.filled(28 * 22050 ~/ 1000, 0),
        _tone(830, 155, .15, 12),
      ],
      TrocSoundCue.complete => <List<double>>[
        for (final frequency in [440, 554, 659, 880]) _tone(frequency, 105, .15, 14),
      ],
      TrocSoundCue.error => <List<double>>[
        _tone(310, 125, .16, 15),
        List<double>.filled(24 * 22050 ~/ 1000, 0),
        _tone(260, 145, .14, 14),
      ],
    };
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

  /// A short, optional urban sound texture: airy harmonics and restrained off-beat pulses.
  /// It is synthesized locally and avoids sampled instruments or folkloric cues.
  static List<double> _urbanAmbience() {
    const sampleRate = 22050;
    const milliseconds = 680;
    final count = sampleRate * milliseconds ~/ 1000;
    return List<double>.generate(count, (index) {
      final time = index / sampleRate;
      final fadeIn = (time / .11).clamp(0.0, 1.0).toDouble();
      final fadeOut = ((milliseconds / 1000 - time) / .18).clamp(0.0, 1.0).toDouble();
      final envelope = fadeIn * fadeOut;
      final pulse = .55 + .45 * math.sin(2 * math.pi * 1.8 * time).abs();
      final bass = math.sin(2 * math.pi * 110 * time);
      final body = .28 * math.sin(2 * math.pi * 164.81 * time + .08 * math.sin(2 * math.pi * .7 * time));
      final air = .12 * math.sin(2 * math.pi * 329.63 * time + .05 * math.sin(2 * math.pi * .35 * time));
      final beatPhase = time % .34;
      final beat = math.exp(-beatPhase * 26) * math.sin(2 * math.pi * 620 * time);
      return .065 * envelope * pulse * (.5 * bass + .35 * body + .15 * air) + .009 * envelope * beat;
    }, growable: false);
  }

  static List<double> _tone(int frequency, int milliseconds, double amplitude, double decay) {
    const sampleRate = 22050;
    final count = sampleRate * milliseconds ~/ 1000;
    return List<double>.generate(count, (index) {
      final time = index / sampleRate;
      final attack = (time / .008).clamp(0.0, 1.0).toDouble();
      final envelope = math.exp(-decay * time) * attack;
      final fundamental = math.sin(2 * math.pi * frequency * time);
      final overtone = .16 * math.sin(2 * math.pi * frequency * 2.01 * time);
      return amplitude * envelope * (fundamental + overtone);
    }, growable: false);
  }
}
