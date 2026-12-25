import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:troc_mobile/main.dart';

void main() {
  testWidgets('blocks production configuration when the official API URL is missing', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: ApiSetupScreen(requireConfiguredApi: true)));
    expect(find.text('Configuration du serveur indisponible'), findsOneWidget);
    expect(find.text('Adresse du serveur TROC (HTTPS)'), findsNothing);
    expect(find.text('Se connecter'), findsNothing);
    expect(find.text('Découvrir la démonstration'), findsOneWidget);
  });

  testWidgets('shows the TROC sign-in screen in development mode', (tester) async {
    await tester.pumpWidget(const TrocApp());
    expect(find.text('TROC'), findsOneWidget);
    expect(find.text('Se connecter'), findsOneWidget);
    expect(find.text('Adresse e-mail'), findsOneWidget);
    expect(find.text('Découvrir la démonstration'), findsOneWidget);
  });

  testWidgets('opens offline demo and verifies SWAP and exchange safeguards without an API URL', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: ApiSetupScreen(requireConfiguredApi: true)));
    await tester.tap(find.text('Découvrir la démonstration'));
    await tester.pumpAndSettle();
    expect(find.text('DÉMONSTRATION — données fictives, aucune opération réelle'), findsOneWidget);
    Future<void> scrollToVisible(Finder target) async {
      for (var attempt = 0; attempt < 12 && target.evaluate().isEmpty; attempt++) {
        await tester.drag(find.byType(ListView).first, const Offset(0, -420));
        await tester.pumpAndSettle();
      }
      expect(target, findsOneWidget);
    }

    for (final listingKey in [
      'listing-photo-Vélo urbain',
      'listing-photo-Machine à café',
      'listing-photo-Cours de guitare',
      'listing-photo-Caftan marocain brodé',
    ]) {
      await scrollToVisible(find.byKey(ValueKey(listingKey)));
    }
    await scrollToVisible(
      find.text('Photographies : Unsplash et Pexels (illustrations de démonstration).'),
    );
    await tester.drag(find.byType(ListView).first, const Offset(0, 1800));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Découvrir SWAP'));
    await tester.pumpAndSettle();
    expect(find.text('Découvrir SWAP'), findsOneWidget);
    expect(find.textContaining('Maximum : 4 participants, initiateur compris.'), findsOneWidget);
    expect(find.text('Chaîne à cinq'), findsNothing);
    await scrollToVisible(find.text('Chaîne circulaire · 4 personnes'));
    expect(find.text('Chaîne circulaire · 4 personnes'), findsOneWidget);
    final fourPersonOption = find.text('Chaîne circulaire · 4 personnes');
    final circularJourneyCard = find.ancestor(of: fourPersonOption, matching: find.byType(InkWell)).first;
    await tester.ensureVisible(fourPersonOption);
    await tester.pumpAndSettle();
    await tester.tap(circularJourneyCard);
    await tester.pumpAndSettle();
    expect(find.text('SWAP CIRCULAIRE'), findsOneWidget);
    expect(find.text('4 participants'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Accord individuel'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Préparation coordonnée'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Remise des biens'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Confirmation finale'), findsOneWidget);
    await tester.tap(find.text('Terminer'));
    await tester.pumpAndSettle();
    expect(find.text('Parcours terminé'), findsOneWidget);
    await tester.tap(find.text('Fermer'));
    await tester.pumpAndSettle();
    await tester.pumpAndSettle();
    await tester.tap(find.text('Échanges').last);
    await tester.pumpAndSettle();
    await scrollToVisible(find.text('Frais de l’opération'));
    expect(find.text('Frais de l’opération'), findsOneWidget);
    expect(find.textContaining('Une chaîne n’est validée qu’après le consentement de tous.'), findsOneWidget);
  });

  
  testWidgets('parcourt aussi le SWAP direct à deux et la chaîne circulaire à trois', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: ApiSetupScreen(requireConfiguredApi: true)));
    await tester.tap(find.text('Découvrir la démonstration'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('SWAP').last);
    await tester.pumpAndSettle();

    final direct = find.text('Échange à deux');
    await tester.ensureVisible(direct);
    await tester.pumpAndSettle();
    await tester.tap(direct);
    await tester.pumpAndSettle();
    expect(find.text('SWAP DIRECT'), findsOneWidget);
    expect(find.text('2 participants').last, findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Accord des deux membres'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Préparation du rendez-vous'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Remise des biens'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Confirmation finale'), findsOneWidget);
    await tester.tap(find.text('Terminer'));
    await tester.pumpAndSettle();
    expect(find.text('Parcours terminé'), findsOneWidget);
    await tester.tap(find.text('Fermer'));
    await tester.pumpAndSettle();
    await tester.pumpAndSettle();

    final three = find.text('Chaîne à trois');
    await tester.ensureVisible(three);
    await tester.pumpAndSettle();
    await tester.tap(three);
    await tester.pumpAndSettle();
    expect(find.text('SWAP CIRCULAIRE'), findsOneWidget);
    expect(find.text('3 participants').last, findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Accord individuel'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Préparation coordonnée'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Remise des biens'), findsOneWidget);
    await tester.tap(find.text('Continuer'));
    await tester.pumpAndSettle();
    expect(find.text('Confirmation finale'), findsOneWidget);
    await tester.tap(find.text('Terminer'));
    await tester.pumpAndSettle();
    expect(find.text('Parcours terminé'), findsOneWidget);
  });

  test('Android launcher, splash and Flutter painter share the exact TROC mark paths', () {
    final splash = File('android/app/src/main/res/drawable/troc_mark_splash.xml').readAsStringSync();
    final launcher = File('android/app/src/main/res/drawable/troc_launcher_icon.xml').readAsStringSync();
    final flutterPainter = File('lib/src/troc_mark.dart').readAsStringSync();
    final pathPattern = RegExp(
      r'<path android:fillColor="#([0-9A-Fa-f]+)" android:pathData="([^"]+)"\s*/>',
    );
    List<String> markPaths(String xml) => pathPattern
        .allMatches(xml)
        .where((match) => match.group(1)!.toUpperCase() != 'FFFDFA')
        .map((match) => '${match.group(1)!.toUpperCase()}:${match.group(2)}')
        .toList(growable: false);

    final splashPaths = markPaths(splash);
    expect(splashPaths, hasLength(6));
    expect(splashPaths.where((path) => path.startsWith('244B3F:')), hasLength(4));
    expect(splashPaths.where((path) => path.startsWith('B9654B:')), hasLength(2));
    expect(markPaths(launcher), equals(splashPaths));
    for (final path in splashPaths) {
      expect(flutterPainter, contains(path.substring(path.indexOf(':') + 1)));
    }
    expect(launcher, contains('android:translateY="57.5"'));
    expect(launcher, contains('android:viewportHeight="310"'));
  });

  test('loads and persists independent sound preferences before startup', () {
    final sound = File('lib/src/troc_sound.dart').readAsStringSync();
    final app = File('lib/main.dart').readAsStringSync();
    final theme = File('lib/src/troc_theme.dart').readAsStringSync();
    expect(sound, contains('FlutterSecureStorage'));
    expect(sound, contains('Future<void> loadSettings()'));
    expect(sound, contains('Future<void> saveSettings()'));
    expect(app, contains('await TrocSound.loadSettings()'));
    expect(app, contains('await TrocSound.saveSettings()'));
    expect(sound, contains("sound.ambience"));
    expect(sound, contains('ambienceEnabled'));
    expect(sound, contains('!launchEnabled && !ambienceEnabled'));
    expect(sound, contains('if (launchEnabled) ...['));
    expect(sound, contains('.clamp(0.0, 1.0).toDouble()'));
    expect(sound, contains('final attack = (time / .008).clamp(0.0, 1.0).toDouble();'));
    expect(theme, contains('0xFF352A24'));
  });

  test('keeps the approved forest-green wordmark and the complete TROC sound identity', () {
    final demo = File('lib/src/demo_screen.dart').readAsStringSync();
    final app = File('lib/main.dart').readAsStringSync();
    final sound = File('lib/src/troc_sound.dart').readAsStringSync();
    expect(demo, contains("letterSpacing: 1.4, color: _teal"));
    expect(app, contains("color: TrocPalette.forest, fontSize: 27"));
    expect(app, contains('TrocSoundCue.launch'));
    expect(app, contains('TrocSoundCue.swapMatch'));
    expect(sound, contains('TrocSoundCue.imageTap'));
    expect(sound, contains('TrocSoundCue.notification'));
    expect(sound, contains('TrocSoundCue.swapMatch'));
    expect(sound, contains('TrocSoundCue.launch'));
    expect(demo, contains('TrocSound.imageTapEnabled'));
    expect(demo, contains('TrocSound.notificationsEnabled'));
    expect(demo, contains('TrocSound.swapEnabled'));
    expect(demo, contains('TrocSound.launchEnabled'));
    expect(demo, contains('TrocSound.ambienceEnabled'));
    expect(app, contains('TrocSound.ambienceEnabled'));
  });

  test('connected app uses the bicolour brand mark, photo preview and new-match-only SWAP sound', () {
    final app = File('lib/main.dart').readAsStringSync();
    expect(app, contains('TrocMark(size: 28)'));
    expect(app, contains('_showListingPhotoPreview'));
    expect(app, contains('InteractiveViewer('));
    expect(app, contains('TrocPalette.clay.withValues(alpha: .20)'));
    expect(app, contains('LinearGradient('));
    expect(app, contains('TrocSoundCue.imageTap'));
    expect(app, contains('_trackSwapMatches(future, announceNew: announceNew)'));
    expect(app, contains('currentKeys.difference(_knownSwapMatchKeys).isNotEmpty'));
    expect(app, contains('_loadSwapMatches(announceNew: true)'));
  });

}
