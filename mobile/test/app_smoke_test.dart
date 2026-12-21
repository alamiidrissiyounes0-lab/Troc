import 'package:flutter_test/flutter_test.dart';
import 'package:troc_mobile/main.dart';

void main() {
  testWidgets('shows the TROC sign-in screen', (tester) async {
    await tester.pumpWidget(const TrocApp());
    expect(find.text('TROC'), findsOneWidget);
    expect(find.text('Se connecter'), findsOneWidget);
    expect(find.text('Adresse e-mail'), findsOneWidget);
  });
}
