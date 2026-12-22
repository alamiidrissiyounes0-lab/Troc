import 'package:flutter/material.dart';

class TrocDemoScreen extends StatefulWidget {
  const TrocDemoScreen({super.key});
  @override
  State<TrocDemoScreen> createState() => _TrocDemoScreenState();
}

class _TrocDemoScreenState extends State<TrocDemoScreen> {
  int _tab = 0;
  static const _listings = [
    ('Vélo urbain', 'Sport & mobilité', 'Casablanca', 'Recherche : ordinateur portable', Icons.directions_bike),
    ('Machine à café', 'Maison', 'Rabat', 'Recherche : petit meuble de rangement', Icons.coffee),
    ('Cours de guitare', 'Services', 'Casablanca', 'Recherche : aide en photographie', Icons.music_note),
  ];

  @override
  Widget build(BuildContext context) {
    final titles = ['Découvrir', 'SWAP intelligent', 'Échanges', 'Prêts'];
    return Scaffold(
      appBar: AppBar(
        toolbarHeight: 66,
        surfaceTintColor: Colors.transparent,
        title: Text(titles[_tab], style: const TextStyle(fontWeight: FontWeight.w800, letterSpacing: -.25)),
        leading: IconButton(tooltip: 'Retour à l’accueil', icon: const Icon(Icons.arrow_back), onPressed: () => Navigator.of(context).maybePop()),
        actions: const [Padding(padding: EdgeInsets.only(right: 16), child: Icon(Icons.swap_horiz_rounded, size: 28))],
      ),
      body: SafeArea(child: Column(children: [
        Container(
          width: double.infinity,
          color: const Color(0xFFFFE9C7),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          child: const Row(children: [
            Icon(Icons.visibility_outlined, size: 18, color: Color(0xFF704515)),
            SizedBox(width: 8),
            Expanded(child: Text('DÉMONSTRATION — données fictives, aucune opération réelle', style: TextStyle(color: Color(0xFF704515), fontSize: 12, fontWeight: FontWeight.w700))),
          ]),
        ),
        Expanded(child: _content()),
      ])),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (value) => setState(() => _tab = value),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.search), label: 'Annonces'),
          NavigationDestination(icon: Icon(Icons.auto_awesome), label: 'SWAP'),
          NavigationDestination(icon: Icon(Icons.handshake_outlined), label: 'Échanges'),
          NavigationDestination(icon: Icon(Icons.inventory_outlined), label: 'Prêts'),
        ],
      ),
    );
  }

  Widget _content() {
    switch (_tab) {
      case 1: return _swap();
      case 2: return _exchanges();
      case 3: return _loans();
      default: return _discover();
    }
  }

  Widget _discover() => ListView(padding: const EdgeInsets.fromLTRB(18, 10, 18, 24), children: [
    Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(23),
        gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF174B3A), Color(0xFF10382C)]),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('DONNER  ·  RECEVOIR  ·  PARTAGER', style: TextStyle(color: Color(0xFFE5D5B9), fontSize: 9, letterSpacing: 1.1, fontWeight: FontWeight.w800)),
        const SizedBox(height: 15),
        const Text('Ce que vous avez peut être ce qu’il vous manque.', style: TextStyle(color: Colors.white, fontSize: 25, height: 1.13, fontWeight: FontWeight.w800, letterSpacing: -.5)),
        const SizedBox(height: 9),
        Text('Le bon échange commence ici.', style: TextStyle(color: Colors.white.withValues(alpha: .78), fontSize: 13)),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: () => setState(() => _tab = 1),
          style: FilledButton.styleFrom(backgroundColor: const Color(0xFFF0E6D5), foregroundColor: const Color(0xFF10382C), elevation: 0, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
          icon: const Icon(Icons.auto_awesome, size: 17),
          label: const Text('Découvrir SWAP', style: TextStyle(fontWeight: FontWeight.w800)),
        ),
      ]),
    ),
    const SizedBox(height: 22),
    Text('À découvrir', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 19, fontWeight: FontWeight.w800)),
    const SizedBox(height: 13),
    const TextField(decoration: InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Que recherchez-vous ?', border: OutlineInputBorder())),
    const SizedBox(height: 16),
    const Wrap(spacing: 8, runSpacing: 8, children: [_DemoChip(label: 'Tout'), _DemoChip(label: 'Maison'), _DemoChip(label: 'Électronique'), _DemoChip(label: 'Services')]),
    const SizedBox(height: 12),
    ..._listings.map((item) => Card(
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        contentPadding: const EdgeInsets.all(12),
        leading: CircleAvatar(radius: 27, backgroundColor: const Color(0xFFE5EEE8), child: Icon(item.$5, color: const Color(0xFF145A43))),
        title: Text(item.$1, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Padding(padding: const EdgeInsets.only(top: 5), child: Text('${item.$2} · ${item.$3}\n${item.$4}')),
        isThreeLine: true,
        trailing: const Icon(Icons.chevron_right),
        onTap: () => _showInfo(item.$1, 'Exemple d’annonce de démonstration. Dans la vraie application, vous pourrez consulter les détails et proposer un échange.'),
      ),
    )),
    const SizedBox(height: 8),
    const _DemoNote(text: 'Dans la version connectée, les annonces proviendront des membres et seront mises à jour en temps réel.'),
  ]);

  Widget _swap() => ListView(padding: const EdgeInsets.fromLTRB(18, 10, 18, 24), children: [
    Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(23),
        color: const Color(0xFF174B3A),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Row(children: [Icon(Icons.auto_awesome, color: Color(0xFFD6A75B), size: 17), SizedBox(width: 7), Text('LE CŒUR DE TROC', style: TextStyle(color: Color(0xFFE5D5B9), fontSize: 9, letterSpacing: 1.2, fontWeight: FontWeight.w800))]),
        const SizedBox(height: 14),
        const Text('Un échange qui trouve son chemin.', style: TextStyle(color: Colors.white, fontSize: 25, height: 1.13, fontWeight: FontWeight.w800, letterSpacing: -.5)),
        const SizedBox(height: 9),
        Text('SWAP rapproche les besoins et les offres, en direct ou en chaîne circulaire.', style: TextStyle(color: Colors.white.withValues(alpha: .78), fontSize: 13, height: 1.4)),
      ]),
    ),
    const SizedBox(height: 19),
    Text('Suggestions de correspondances', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontSize: 18, fontWeight: FontWeight.w800)),
    const SizedBox(height: 10),
    const Card(child: ListTile(leading: Icon(Icons.auto_awesome, color: Color(0xFF145A43)), title: Text('Suggestions de correspondances'), subtitle: Text('Exemple simulé · classement heuristique'))),
    Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Row(children: [Icon(Icons.swap_horiz, color: Color(0xFF145A43)), SizedBox(width: 8), Text('Échange direct', style: TextStyle(fontWeight: FontWeight.w700))]),
      const SizedBox(height: 10),
      const Text('Votre vélo urbain ↔ l’ordinateur portable de Samira'),
      const SizedBox(height: 10),
      const LinearProgressIndicator(value: .91, minHeight: 7),
      const SizedBox(height: 6),
      const Text('Compatibilité indicative : 91/100'),
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => _showSwapJourney(circular: false), child: const Text('Voir le parcours complet'))),
    ]))),
    Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Row(children: [Icon(Icons.hub_outlined, color: Color(0xFF145A43)), SizedBox(width: 8), Text('Chaîne circulaire · 4 personnes', style: TextStyle(fontWeight: FontWeight.w700))]),
      const SizedBox(height: 14),
      const _SwapPerson(name: 'Vous', item: 'Vélo', color: Color(0xFF145A43)),
      const _SwapPerson(name: 'Samira', item: 'Ordinateur', color: Color(0xFFB84432)),
      const _SwapPerson(name: 'Amine', item: 'Appareil photo', color: Color(0xFFC18A45)),
      const _SwapPerson(name: 'Nora', item: 'Tablette', color: Color(0xFF53615A)),
      const SizedBox(height: 8),
      const Text('Chaque participant reçoit le bien qu’il recherche. Maximum : 4 participants, initiateur compris.'),
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => _showSwapJourney(circular: true, participantCount: 4), child: const Text('Parcourir les étapes'))),
    ]))),
    Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Row(children: [Icon(Icons.hub_outlined, color: Color(0xFF145A43)), SizedBox(width: 8), Text('Chaîne circulaire · 3 personnes', style: TextStyle(fontWeight: FontWeight.w700))]),
      const SizedBox(height: 8),
      const Text('Une boucle à trois membres : chacun remet un bien et reçoit celui qu’il recherche.'),
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => _showSwapJourney(circular: true, participantCount: 3), child: const Text('Parcourir les étapes'))),
    ]))),
    const Card(child: ListTile(leading: Icon(Icons.volunteer_activism_outlined), title: Text('Don gratuit'), subtitle: Text('Une annonce peut aussi être proposée gratuitement, sans contrepartie.'))),
    const _DemoNote(text: 'Les personnes, annonces et scores affichés ici sont entièrement fictifs.'),
  ]);

  Widget _exchanges() => ListView(padding: const EdgeInsets.all(16), children: [
    Text('Suivre mes échanges', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
    const SizedBox(height: 12),
    const _StepCard(title: 'Proposition envoyée', subtitle: 'Vélo urbain contre ordinateur portable', state: 'En attente de réponse', icon: Icons.hourglass_top, progress: .25),
    const _StepCard(title: 'Chaîne circulaire', subtitle: '4 participants · 4 annonces', state: 'Accords en cours', icon: Icons.hub_outlined, progress: .65),
    const _StepCard(title: 'Remise et réception', subtitle: 'Confirmation par chaque participant', state: 'Étape de confirmation', icon: Icons.fact_check_outlined, progress: .85),
    const Card(child: ListTile(leading: Icon(Icons.payments_outlined), title: Text('Frais de l’opération'), subtitle: Text('Après acceptation collective, chaque participant règle individuellement les frais prévus. Le montant et les règles de remboursement en cas d’annulation restent à finaliser.'))),
    const _DemoNote(text: 'Une chaîne n’est validée qu’après le consentement de tous. Les annonces ne sont réservées qu’après tous les accords. Toute modification annule les consentements et préparations ; un retrait ou un litige bloque la clôture normale.'),
    const _DemoNote(text: 'Les étapes réelles comprennent les propositions, les accords individuels, la préparation par chacun, la remise des biens et la confirmation de réception.'),
  ]);

  Widget _loans() => ListView(padding: const EdgeInsets.all(16), children: [
    Text('Prêts entre membres', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
    const SizedBox(height: 12),
    const Card(child: ListTile(leading: Icon(Icons.handshake_outlined), title: Text('Prêt contre service'), subtitle: Text('Emprunter un outil en échange d’un service convenu.'))),
    const Card(child: ListTile(leading: Icon(Icons.inventory_outlined), title: Text('Prêt gratuit'), subtitle: Text('Mettre temporairement un objet à disposition sans contrepartie.'))),
    const SizedBox(height: 8),
    const _DemoNote(text: 'Les prêts sont distincts des échanges de troc. Le prêt contre service reste une possibilité.'),
  ]);

  Future<void> _showSwapJourney({required bool circular, int participantCount = 4}) async {
    final steps = circular
        ? [
            ('Proposition collective', 'SWAP assemble une chaîne de $participantCount personnes. Chaque annonce, le bien attendu et le destinataire sont présentés avant toute décision.', Icons.hub_outlined),
            ('Accord individuel', 'Les $participantCount membres examinent la proposition et donnent leur propre accord. Un seul refus ou une modification empêche la validation collective.', Icons.how_to_reg_outlined),
            ('Préparation coordonnée', 'Chaque participant confirme que les biens sont prêts. Aucun bien ne doit être remis avant ces confirmations.', Icons.groups_outlined),
            ('Remises et confirmation', 'Les remises suivent les destinataires affichés. Chaque réception est confirmée, puis chaque membre confirme la réalisation globale.', Icons.task_alt_outlined),
          ]
        : [
            ('Votre proposition', 'Vous comparez votre annonce avec celle de l’autre membre. Les biens, leur état et les conditions sont précisés.', Icons.compare_arrows_rounded),
            ('Accord des deux membres', 'Chacun accepte explicitement les mêmes conditions. Une modification impose un nouvel accord.', Icons.how_to_reg_outlined),
            ('Préparation du rendez-vous', 'Les deux membres confirment leur disponibilité et la préparation des biens avant la remise.', Icons.event_available_outlined),
            ('Remise et confirmation', 'Chacun confirme la réception du bien attendu, puis la réalisation de l’échange.', Icons.task_alt_outlined),
          ];
    var step = 0;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => Dialog(
          backgroundColor: const Color(0xFFF7F5EF),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(23)),
          child: Padding(padding: const EdgeInsets.all(22), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Text(circular ? 'SWAP CIRCULAIRE' : 'SWAP DIRECT', style: const TextStyle(color: Color(0xFF174B3A), fontSize: 10, letterSpacing: 1.2, fontWeight: FontWeight.w800)),
              IconButton(onPressed: () => Navigator.pop(dialogContext), icon: const Icon(Icons.close_rounded)),
            ]),
            Text(circular ? '$participantCount participants' : '2 participants', style: const TextStyle(color: Color(0xFF182820), fontSize: 21, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            Row(children: List.generate(4, (index) => Expanded(child: Container(height: 4, margin: EdgeInsets.only(right: index == 3 ? 0 : 5), decoration: BoxDecoration(color: index <= step ? const Color(0xFF174B3A) : const Color(0xFFE1E4DC), borderRadius: BorderRadius.circular(4)))))),
            const SizedBox(height: 22),
            Container(width: 58, height: 58, decoration: BoxDecoration(color: const Color(0xFFE6EEE7), borderRadius: BorderRadius.circular(18)), child: Icon(steps[step].$3, color: const Color(0xFF174B3A), size: 29)),
            const SizedBox(height: 16),
            Text('ÉTAPE ' + (step + 1).toString() + ' / 4', style: const TextStyle(color: Color(0xFFC66A50), fontSize: 10, letterSpacing: 1, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            Text(steps[step].$1, style: const TextStyle(color: Color(0xFF182820), fontSize: 19, fontWeight: FontWeight.w800)),
            const SizedBox(height: 9),
            Text(steps[step].$2, style: const TextStyle(color: Color(0xFF68756D), fontSize: 13, height: 1.5)),
            const SizedBox(height: 17),
            Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: const Color(0xFFECEFE8), borderRadius: BorderRadius.circular(12)), child: const Text('Démonstration hors ligne : aucun bien n’est réservé et aucune opération réelle n’est déclenchée.', style: TextStyle(color: Color(0xFF174B3A), fontSize: 11, height: 1.4))),
            const SizedBox(height: 18),
            Row(children: [
              if (step > 0) Expanded(child: OutlinedButton(onPressed: () => setDialogState(() => step--), child: const Text('Retour'))),
              if (step > 0) const SizedBox(width: 9),
              Expanded(flex: 2, child: FilledButton(onPressed: () {
                if (step < 3) { setDialogState(() => step++); }
                else { Navigator.pop(dialogContext); _showInfo('Parcours terminé', 'Vous avez parcouru les quatre étapes du SWAP. Dans la version connectée, chaque accord et chaque confirmation seront enregistrés individuellement.'); }
              }, child: Text(step == 3 ? 'Terminer' : 'Continuer'))),
            ]),
          ])),
        ),
      ),
    );
  }

  void _showInfo(String title, String message) {
    showDialog<void>(context: context, builder: (context) => AlertDialog(
      title: Text(title), content: Text(message),
      actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Fermer'))],
    ));
  }
}

class _DemoChip extends StatelessWidget {
  const _DemoChip({required this.label});
  final String label;
  @override
  Widget build(BuildContext context) => Chip(label: Text(label), backgroundColor: const Color(0xFFE5EEE8), side: BorderSide.none);
}

class _DemoNote extends StatelessWidget {
  const _DemoNote({required this.text});
  final String text;
  @override
  Widget build(BuildContext context) => Card(color: const Color(0xFFF1E9DC), child: Padding(padding: const EdgeInsets.all(14), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [const Icon(Icons.info_outline, size: 19), const SizedBox(width: 8), Expanded(child: Text(text, style: const TextStyle(fontSize: 12)))])));
}

class _SwapPerson extends StatelessWidget {
  const _SwapPerson({required this.name, required this.item, required this.color});
  final String name;
  final String item;
  final Color color;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.only(bottom: 8), child: Row(children: [CircleAvatar(radius: 13, backgroundColor: color, child: const Icon(Icons.person, size: 15, color: Colors.white)), const SizedBox(width: 9), Expanded(child: Text(name, style: const TextStyle(fontWeight: FontWeight.w600))), const Icon(Icons.arrow_forward, size: 16), const SizedBox(width: 8), Text(item)]));
}

class _StepCard extends StatelessWidget {
  const _StepCard({required this.title, required this.subtitle, required this.state, required this.icon, required this.progress});
  final String title;
  final String subtitle;
  final String state;
  final IconData icon;
  final double progress;
  @override
  Widget build(BuildContext context) => Card(margin: const EdgeInsets.only(bottom: 12), child: Padding(padding: const EdgeInsets.all(14), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Row(children: [Icon(icon, color: const Color(0xFF145A43)), const SizedBox(width: 8), Expanded(child: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)))]), const SizedBox(height: 5), Text(subtitle), const SizedBox(height: 10), LinearProgressIndicator(value: progress, minHeight: 6), const SizedBox(height: 7), Text(state, style: Theme.of(context).textTheme.bodySmall)])));
}
