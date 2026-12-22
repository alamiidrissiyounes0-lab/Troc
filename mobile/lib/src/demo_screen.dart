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
        title: Text(titles[_tab], style: const TextStyle(fontWeight: FontWeight.w700)),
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

  Widget _discover() => ListView(padding: const EdgeInsets.all(16), children: [
    Text('Le bon échange, près de chez vous.', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
    const SizedBox(height: 6),
    const Text('Découvrez des objets et des services proposés par la communauté.'),
    const SizedBox(height: 16),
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

  Widget _swap() => ListView(padding: const EdgeInsets.all(16), children: [
    Text('L’intelligence du troc', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
    const SizedBox(height: 6),
    const Text('SWAP repère des échanges directs et des chaînes circulaires, sans argent ni crédits.'),
    const SizedBox(height: 16),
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
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => _showSwapJourney(circular: true), child: const Text('Parcourir les 4 étapes'))),
    ]))),
    Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Row(children: [Icon(Icons.hub_outlined, color: Color(0xFF145A43)), SizedBox(width: 8), Text('Chaîne circulaire · 3 personnes', style: TextStyle(fontWeight: FontWeight.w700))]),
      const SizedBox(height: 8),
      const Text('Une boucle à trois membres : chacun remet un bien et reçoit celui qu’il recherche.'),
      Align(alignment: Alignment.centerRight, child: TextButton(onPressed: () => _showSwapJourney(circular: true, participantCount: 3), child: const Text('Parcourir les 4 étapes'))),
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
            ('1. Proposition collective', 'SWAP assemble une chaîne de $participantCount personnes. Chaque annonce, le bien attendu et le destinataire sont présentés avant toute décision.', Icons.hub_outlined),
            ('2. Accord individuel', 'Les $participantCount membres examinent la proposition et donnent leur propre accord. Un seul refus ou une modification empêche la validation collective.', Icons.how_to_reg_outlined),
            ('3. Préparation coordonnée', 'Chaque participant confirme que les biens sont prêts et que le groupe est réuni. Aucun bien ne doit être remis avant ces confirmations.', Icons.groups_outlined),
            ('4. Remises et confirmation finale', 'Les remises suivent les destinataires affichés. Chaque réception est confirmée, puis chaque membre confirme la réalisation globale.', Icons.task_alt_outlined),
          ]
        : const [
            ('1. Proposition', 'Vous comparez votre annonce avec celle de l’autre membre. Les biens, leur état et les conditions sont précisés.', Icons.swap_horiz_rounded),
            ('2. Accord des deux membres', 'Chacun accepte explicitement les mêmes conditions. Une modification impose un nouvel accord.', Icons.how_to_reg_outlined),
            ('3. Préparation du rendez-vous', 'Les deux membres confirment leur disponibilité et la préparation des biens avant la remise.', Icons.event_available_outlined),
            ('4. Remise et confirmation finale', 'Chacun confirme la réception du bien attendu, puis la réalisation de l’échange.', Icons.task_alt_outlined),
          ];
    var step = 0;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          title: Text(circular ? 'SWAP circulaire · $participantCount membres' : 'SWAP direct · 2 membres'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                Text('ÉTAPE ${step + 1} SUR ${steps.length}', style: Theme.of(context).textTheme.labelSmall?.copyWith(letterSpacing: 1.2, fontWeight: FontWeight.w800, color: const Color(0xFF145A43))),
                const SizedBox(height: 8),
                ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: (step + 1) / steps.length, minHeight: 7, backgroundColor: const Color(0xFFE7E0D5))),
                const SizedBox(height: 20),
                Icon(steps[step].$3, size: 34, color: const Color(0xFF145A43)),
                const SizedBox(height: 12),
                Text(steps[step].$1, style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 8),
                Text(steps[step].$2),
                const SizedBox(height: 14),
                const Text('DÉMONSTRATION HORS LIGNE', style: TextStyle(fontSize: 11, letterSpacing: 1, fontWeight: FontWeight.w700, color: Color(0xFF8A6A43))),
                const SizedBox(height: 4),
                const Text('Aucune annonce n’est réservée, aucun paiement n’est déclenché et aucun échange réel n’est confirmé.', style: TextStyle(fontSize: 12)),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Fermer')),
            if (step > 0) TextButton(onPressed: () => setDialogState(() => step--), child: const Text('Précédent')),
            FilledButton(
              onPressed: () {
                if (step < steps.length - 1) {
                  setDialogState(() => step++);
                } else {
                  Navigator.pop(dialogContext);
                  _showInfo('Parcours terminé', 'Vous avez parcouru les quatre étapes du SWAP. Dans l’application connectée, chaque accord et chaque confirmation seront enregistrés individuellement.');
                }
              },
              child: Text(step == steps.length - 1 ? 'Terminer la démonstration' : 'Étape suivante'),
            ),
          ],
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
