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
    expect(find.text('Vélo urbain'), findsOneWidget);
    await tester.tap(find.text('SWAP').last);
    await tester.pumpAndSettle();
    expect(find.text('Chaîne circulaire · 4 personnes'), findsOneWidget);
    expect(find.textContaining('Maximum : 4 participants, initiateur compris.'), findsOneWidget);
    await tester.tap(find.byIcon(Icons.handshake_outlined));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text('Frais de l’opération'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('Frais de l’opération'), findsOneWidget);
    expect(find.textContaining('Une chaîne n’est validée qu’après le consentement de tous.'), findsOneWidget);
  });
  testWidgets('parcourt réellement les quatre étapes du SWAP direct', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: ApiSetupScreen(requireConfiguredApi: true)));
    await tester.tap(find.text('Découvrir la démonstration'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('SWAP').last);
    await tester.pumpAndSettle();

    await tester.tap(find.text('Voir le parcours complet'));
    await tester.pumpAndSettle();
    expect(find.text('SWAP direct · 2 membres'), findsOneWidget);
    expect(find.text('ÉTAPE 1 SUR 4'), findsOneWidget);
    expect(find.text('1. Proposition'), findsOneWidget);

    await tester.tap(find.text('Étape suivante'));
    await tester.pumpAndSettle();
    expect(find.text('ÉTAPE 2 SUR 4'), findsOneWidget);
    expect(find.text('2. Accord des deux membres'), findsOneWidget);

    await tester.tap(find.text('Précédent'));
    await tester.pumpAndSettle();
    expect(find.text('ÉTAPE 1 SUR 4'), findsOneWidget);

    for (var step = 2; step <= 4; step++) {
      await tester.tap(find.text('Étape suivante'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE $step SUR 4'), findsOneWidget);
    }
    expect(find.text('4. Remise et confirmation finale'), findsOneWidget);
    await tester.tap(find.text('Terminer la démonstration'));
    await tester.pumpAndSettle();
    expect(find.text('Parcours terminé'), findsOneWidget);
    expect(find.textContaining('chaque accord et chaque confirmation'), findsOneWidget);
  });
  testWidgets('parcourt la chaîne circulaire à trois membres sans dépasser la limite', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: ApiSetupScreen(requireConfiguredApi: true)));
    await tester.tap(find.text('Découvrir la démonstration'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('SWAP').last);
    await tester.pumpAndSettle();

    final threeMemberJourneyButton = find.widgetWithText(TextButton, 'Parcourir les 4 étapes').last;
    await tester.ensureVisible(threeMemberJourneyButton);
    await tester.pumpAndSettle();
    await tester.tap(threeMemberJourneyButton);
    await tester.pumpAndSettle();
    expect(find.text('SWAP circulaire · 3 membres'), findsOneWidget);
    expect(find.textContaining('chaîne de 3 personnes'), findsOneWidget);
    expect(find.text('ÉTAPE 1 SUR 4'), findsOneWidget);

    for (var step = 2; step <= 4; step++) {
      await tester.tap(find.text('Étape suivante'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE $step SUR 4'), findsOneWidget);
    }
    expect(find.text('4. Remises et confirmation finale'), findsOneWidget);
  });

}
