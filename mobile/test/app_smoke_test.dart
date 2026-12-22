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
    await tester.scrollUntilVisible(
      find.text('Chaîne circulaire · 4 personnes'),
      280,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Chaîne circulaire · 4 personnes'), findsOneWidget);
    expect(find.textContaining('Maximum : 4 participants, initiateur compris.'), findsOneWidget);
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
    expect(find.text('Remises et confirmations'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.close_rounded));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Échanges').last);
    await tester.pumpAndSettle();
    expect(find.text('Frais de l’opération'), findsOneWidget);
    expect(find.textContaining('Une chaîne n’est validée qu’après le consentement de tous.'), findsOneWidget);
  });
}
