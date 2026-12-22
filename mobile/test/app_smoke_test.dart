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
    await tester.scrollUntilVisible(find.text('Vélo urbain'), 260, scrollable: find.byType(Scrollable).last);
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
}
