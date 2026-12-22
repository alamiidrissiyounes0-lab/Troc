import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

class TrocDemoScreen extends StatefulWidget {
  const TrocDemoScreen({super.key});
  @override
  State<TrocDemoScreen> createState() => _TrocDemoScreenState();
}

class _TrocDemoScreenState extends State<TrocDemoScreen> {
  int _tab = 0;
  bool _soundEnabled = true;
  static const _ink = Color(0xFF20272B);
  static const _muted = Color(0xFF77736C);
  static const _paper = Color(0xFFF5F1E9);
  static const _teal = Color(0xFF263E49);
  static const _coral = Color(0xFFC65D47);
  static const _gold = Color(0xFFD19A57);
  static const _line = Color(0xFFE7E1D7);
  static const _listings = [
    ('Vélo urbain', 'Sport & mobilité', 'Casablanca', 'Cherche un ordinateur', Icons.directions_bike, Color(0xFFE7EBDD), Color(0xFF536D55), 'https://images.unsplash.com/photo-1601840713997-8e58ae8ceca3?auto=format&fit=crop&w=480&q=82'),
    ('Machine à café', 'Maison', 'Rabat', 'Cherche un meuble compact', Icons.coffee, Color(0xFFF2E2D2), Color(0xFF9B6046), 'https://images.unsplash.com/photo-1772442363880-17ad476bdfee?auto=format&fit=crop&w=480&q=82'),
    ('Cours de guitare', 'Services', 'Casablanca', 'Cherche aide photo', Icons.music_note, Color(0xFFE4E8ED), Color(0xFF536579), 'https://images.unsplash.com/photo-1659384014880-18af9a1aaaeb?auto=format&fit=crop&w=480&q=82'),
    ('Caftan marocain brodé', 'Mode & tradition', 'Fès', 'Cherche un prêt ou un échange', Icons.checkroom, Color(0xFFF0E5E2), Color(0xFF8B4D45), 'https://images.pexels.com/photos/33846700/pexels-photo-33846700.jpeg?cs=srgb&dl=pexels-abdelilah-hibat-allah-1652683667-33846700.jpg&fm=jpg'),
  ];

  @override
  Widget build(BuildContext context) {
    
    return Theme(
      data: Theme.of(context).copyWith(
        scaffoldBackgroundColor: _paper,
        appBarTheme: const AppBarTheme(backgroundColor: _paper, foregroundColor: _ink, elevation: 0),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: const Color(0xFFFFFCF7),
          indicatorColor: const Color(0xFFE8ECE8),
          elevation: 0,
          height: 68,
          labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
            color: states.contains(WidgetState.selected) ? _teal : _muted,
            fontSize: 10,
            fontWeight: states.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w500,
          )),
        ),
      ),
      child: Scaffold(
        appBar: AppBar(
          toolbarHeight: 62,
          leadingWidth: 62,
          leading: IconButton(
            tooltip: 'Retour',
            icon: const Icon(Icons.arrow_back_rounded, size: 21),
            onPressed: () => Navigator.of(context).maybePop(),
          ),
          title: Row(children: [
            Container(
              width: 31, height: 31,
              decoration: BoxDecoration(color: _teal, borderRadius: BorderRadius.circular(10)),
              child: const Icon(Icons.sync_alt_rounded, color: Colors.white, size: 19),
            ),
            const SizedBox(width: 9),
            const Text('TROC', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, letterSpacing: 1.4, color: _ink)),
            const SizedBox(width: 9),
            Container(width: 4, height: 4, decoration: const BoxDecoration(color: _coral, shape: BoxShape.circle)),
            const SizedBox(width: 7),
            const Text('DÉMO', style: TextStyle(fontSize: 9, letterSpacing: 1.1, fontWeight: FontWeight.w800, color: _muted)),
          ]),
          actions: [
            IconButton(onPressed: _showSettings, tooltip: 'Réglages', icon: const Icon(Icons.tune_rounded, size: 23)),
            const SizedBox(width: 7),
          ],
        ),
        body: SafeArea(child: Column(children: [
          Expanded(child: _content()),
        ])),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tab,
          onDestinationSelected: (value) {
            if (value == _tab) return;
            setState(() => _tab = value);
            if (_soundEnabled) SystemSound.play(SystemSoundType.click);
          },
          destinations: const [
            NavigationDestination(icon: Icon(Icons.grid_view_rounded), selectedIcon: Icon(Icons.grid_view_rounded), label: 'Découvrir'),
            NavigationDestination(icon: Icon(Icons.hub_outlined), selectedIcon: Icon(Icons.hub_rounded), label: 'SWAP'),
            NavigationDestination(icon: Icon(Icons.swap_horiz_rounded), selectedIcon: Icon(Icons.swap_horiz_rounded), label: 'Échanges'),
            NavigationDestination(icon: Icon(Icons.handyman_outlined), selectedIcon: Icon(Icons.handyman_rounded), label: 'Prêts'),
          ],
        ),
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

  Widget _page(List<Widget> children) => ListView(
    padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
    children: [
      _demoTag(),
      const SizedBox(height: 18),
      ...children,
    ],
  );

  Widget _demoTag() => Row(children: [
    const Icon(Icons.visibility_outlined, size: 14, color: _muted),
    const SizedBox(width: 6),
    const Text('APERÇU INTERACTIF · DONNÉES FICTIVES', style: TextStyle(fontSize: 9, letterSpacing: 1, color: _muted, fontWeight: FontWeight.w700)),
  ]);

  Widget _discover() => _page([
    const Text('DÉMONSTRATION — données fictives, aucune opération réelle', style: TextStyle(fontSize: 9, color: _muted, fontWeight: FontWeight.w800)),
    const SizedBox(height: 12),
    const Text('Bonjour', style: TextStyle(fontSize: 14, color: _muted, fontWeight: FontWeight.w500)),
    const SizedBox(height: 3),
    const Text('Et si on échangeait ?', style: TextStyle(fontSize: 29, height: 1.08, letterSpacing: -1.1, color: _ink, fontWeight: FontWeight.w900)),
    const SizedBox(height: 17),
    Container(
      padding: const EdgeInsets.fromLTRB(20, 19, 18, 18),
      decoration: BoxDecoration(color: _teal, borderRadius: BorderRadius.circular(22)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5), decoration: BoxDecoration(color: Colors.white.withValues(alpha: .12), borderRadius: BorderRadius.circular(20)),
            child: const Text('L’INTELLIGENCE DU TROC', style: TextStyle(color: Color(0xFFE9D7B9), fontSize: 8, letterSpacing: 1.1, fontWeight: FontWeight.w800))),
          const Spacer(),
          const Icon(Icons.north_east_rounded, color: Color(0xFFE9D7B9), size: 19),
        ]),
        const SizedBox(height: 16),
        const Text('Votre objet a\npeut-être déjà\ntrouvé sa place.', style: TextStyle(color: Colors.white, fontSize: 27, height: 1.04, letterSpacing: -.7, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        Text('Des échanges directs ou des chaînes à plusieurs. Sans monnaie entre les membres.', style: TextStyle(color: Colors.white.withValues(alpha: .78), fontSize: 12, height: 1.45)),
        const SizedBox(height: 17),
        SizedBox(height: 42, child: FilledButton(
          onPressed: () => setState(() => _tab = 1),
          style: FilledButton.styleFrom(backgroundColor: const Color(0xFFE9D7B9), foregroundColor: _ink, padding: const EdgeInsets.symmetric(horizontal: 16), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
          child: const Row(mainAxisSize: MainAxisSize.min, children: [Text('Découvrir SWAP', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)), SizedBox(width: 9), Icon(Icons.arrow_forward_rounded, size: 16)]),
        )),
      ]),
    ),
    const SizedBox(height: 25),
    Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
      const Expanded(child: Text('À découvrir', style: TextStyle(fontSize: 20, color: _ink, fontWeight: FontWeight.w900, letterSpacing: -.5))),
      TextButton(onPressed: () => _showInfo('Toutes les annonces', 'La recherche complète sera disponible dans la version connectée.'), child: const Text('Tout voir', style: TextStyle(color: _coral, fontWeight: FontWeight.w800, fontSize: 11))),
    ]),
    const SizedBox(height: 9),
    Container(
      decoration: BoxDecoration(color: const Color(0xFFFFFCF7), borderRadius: BorderRadius.circular(14), border: Border.all(color: _line)),
      child: const TextField(
        decoration: InputDecoration(
          hintText: 'Un objet, un service, une envie…',
          hintStyle: TextStyle(color: Color(0xFF99948C), fontSize: 12),
          prefixIcon: Icon(Icons.search_rounded, color: _muted, size: 20),
          border: InputBorder.none,
          contentPadding: EdgeInsets.symmetric(vertical: 14),
        ),
      ),
    ),
    const SizedBox(height: 14),
    const Wrap(spacing: 7, runSpacing: 7, children: [
      _CategoryPill(label: 'Tout', selected: true),
      _CategoryPill(label: 'Maison'),
      _CategoryPill(label: 'Mobilité'),
      _CategoryPill(label: 'Services'),
    ]),
    const SizedBox(height: 17),
    ..._listings.map((item) => _ListingTile(
      title: item.$1, category: item.$2, city: item.$3, wanted: item.$4,
      icon: item.$5, background: item.$6, foreground: item.$7, imageUrl: item.$8,
      onTap: () => _showInfo(item.$1, 'Annonce fictive de démonstration. Dans TROC, vous pourrez consulter les détails et proposer un échange.'),
    )),
    const SizedBox(height: 6),
    const Text('Les annonces présentées sont des exemples de démonstration.', style: TextStyle(color: _muted, fontSize: 10, height: 1.4)),
    const SizedBox(height: 4),
    const Text('Photographies : Unsplash et Pexels (illustrations de démonstration).', style: TextStyle(color: _muted, fontSize: 9, height: 1.35)),
  ]);

  Widget _swap() => _page([
    const Text('Le moteur d’échange', style: TextStyle(fontSize: 13, color: _muted)),
    const SizedBox(height: 3),
    const Text('Découvrir SWAP', style: TextStyle(fontSize: 28, color: _ink, fontWeight: FontWeight.w900, letterSpacing: -.8)),
    const SizedBox(height: 7),
    const Text('Il ne cherche pas seulement un échange à deux. Il peut relier plusieurs besoins dans une même boucle.', style: TextStyle(fontSize: 12, height: 1.5, color: _muted)),
    const SizedBox(height: 19),
    Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(color: const Color(0xFFE9E4D9), borderRadius: BorderRadius.circular(19)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('UNE LOGIQUE SIMPLE', style: TextStyle(fontSize: 9, letterSpacing: 1.2, color: _muted, fontWeight: FontWeight.w800)),
        const SizedBox(height: 13),
        Row(children: [
          _flowNode('VOUS', Icons.inventory_2_outlined, _teal),
          const Expanded(child: _FlowLine()),
          _flowNode('MEMBRE A', Icons.person_outline, _coral),
          const Expanded(child: _FlowLine()),
          _flowNode('MEMBRE B', Icons.person_outline, _gold),
        ]),
        const SizedBox(height: 12),
        const Text('Chacun donne ce qu’il possède et reçoit ce qu’il recherche.', style: TextStyle(fontSize: 11, color: _ink, height: 1.4)),
      ]),
    ),
    const SizedBox(height: 22),
    const Text('Des possibilités concrètes', style: TextStyle(fontSize: 19, color: _ink, fontWeight: FontWeight.w900, letterSpacing: -.4)),
    const SizedBox(height: 11),
    _SwapOption(
      eyebrow: 'SIMPLE ET DIRECT',
      title: 'Échange à deux',
      description: 'Votre vélo contre l’ordinateur de Samira.',
      people: '2 participants',
      accent: _teal,
      icon: Icons.compare_arrows_rounded,
      onTap: () => _showSwapJourney(circular: false),
    ),
    _SwapOption(
      eyebrow: 'BOUCLE CIRCULAIRE',
      title: 'Chaîne à trois',
      description: 'Trois membres, trois biens, chacun reçoit ce qu’il cherche.',
      people: '3 participants',
      accent: _coral,
      icon: Icons.hub_outlined,
      onTap: () => _showSwapJourney(circular: true, participantCount: 3),
    ),
    _SwapOption(
      eyebrow: 'BOUCLE CIRCULAIRE',
      title: 'Chaîne circulaire · 4 personnes',
      description: 'Une boucle complète, initiateur compris. Maximum : 4 participants, initiateur compris.',
      people: '4 participants maximum',
      accent: _gold,
      icon: Icons.account_tree_outlined,
      onTap: () => _showSwapJourney(circular: true, participantCount: 4),
    ),
    const SizedBox(height: 8),
    const Text('Exemples simulés : les correspondances affichées ne sont pas calculées à partir d’annonces réelles.', style: TextStyle(fontSize: 10, color: _muted, height: 1.4)),
  ]);

  Widget _flowNode(String label, IconData icon, Color color) => Column(children: [
    Container(width: 43, height: 43, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(14)), child: Icon(icon, color: Colors.white, size: 21)),
    const SizedBox(height: 6),
    Text(label, style: const TextStyle(fontSize: 8, color: _muted, fontWeight: FontWeight.w800)),
  ]);

  Widget _exchanges() => _page([
    const Text('Votre activité', style: TextStyle(fontSize: 13, color: _muted)),
    const SizedBox(height: 3),
    const Text('Mes échanges', style: TextStyle(fontSize: 28, color: _ink, fontWeight: FontWeight.w900, letterSpacing: -.8)),
    const SizedBox(height: 16),
    const _ActivityCard(title: 'Proposition envoyée', detail: 'Vélo urbain ↔ ordinateur portable', status: 'En attente', progress: .25, color: _gold, icon: Icons.outbox_outlined),
    const _ActivityCard(title: 'Chaîne circulaire', detail: '4 membres · 4 annonces', status: 'Accords en cours', progress: .65, color: _coral, icon: Icons.hub_outlined),
    const _ActivityCard(title: 'Remise et réception', detail: 'Confirmation par chaque membre', status: 'À confirmer', progress: .85, color: _teal, icon: Icons.fact_check_outlined),
    const SizedBox(height: 10),
    _infoPanel('Des règles claires', 'Une chaîne n’est validée qu’après le consentement de tous. Une modification impose de nouveaux accords. Les remises et réceptions sont confirmées individuellement.'),
    const SizedBox(height: 10),
    _infoPanel('Frais de l’opération', 'Le principe envisagé est un paiement individuel après acceptation. Les montants et les règles en cas d’annulation restent à finaliser.'),
  ]);

  Widget _loans() => _page([
    const Text('Prêter autrement', style: TextStyle(fontSize: 13, color: _muted)),
    const SizedBox(height: 3),
    const Text('Les prêts entre membres', style: TextStyle(fontSize: 26, color: _ink, fontWeight: FontWeight.w900, letterSpacing: -.8)),
    const SizedBox(height: 8),
    const Text('Le prêt est distinct du troc. Les deux formes restent possibles.', style: TextStyle(fontSize: 12, color: _muted, height: 1.45)),
    const SizedBox(height: 17),
    _LoanCard(title: 'Prêt contre service', detail: 'Un outil prêté en échange d’un service convenu entre les membres.', icon: Icons.handshake_outlined, color: _coral),
    _LoanCard(title: 'Prêt gratuit', detail: 'Mettre temporairement un objet à disposition, sans contrepartie.', icon: Icons.volunteer_activism_outlined, color: _teal),
    const SizedBox(height: 8),
    _infoPanel('À retenir', 'Les conditions, la durée et la restitution sont convenues entre les membres.'),
  ]);

  Widget _infoPanel(String title, String body) => Container(
    padding: const EdgeInsets.all(15),
    decoration: BoxDecoration(color: const Color(0xFFECE8DF), borderRadius: BorderRadius.circular(15)),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text(title, style: const TextStyle(fontSize: 12, color: _ink, fontWeight: FontWeight.w800)),
      const SizedBox(height: 5),
      Text(body, style: const TextStyle(fontSize: 11, color: _muted, height: 1.45)),
    ]),
  );

  Future<void> _showSwapJourney({required bool circular, int participantCount = 4}) async {
    final steps = circular
      ? [
          ('Proposition collective', 'SWAP assemble une chaîne de $participantCount personnes. Chaque bien, le besoin correspondant et le destinataire sont présentés avant toute décision.', Icons.hub_outlined),
          ('Accord individuel', 'Les $participantCount membres examinent la même proposition. Un seul refus ou une modification empêche la validation collective.', Icons.how_to_reg_outlined),
          ('Préparation coordonnée', 'Chaque membre confirme que son bien est prêt. Aucun bien ne doit être remis avant ces confirmations.', Icons.groups_outlined),
          ('Remises et confirmations', 'Chacun remet le bien au destinataire prévu puis confirme la réception du bien attendu.', Icons.task_alt_outlined),
        ]
      : [
          ('Votre proposition', 'Vous comparez votre annonce avec celle de l’autre membre. Les biens, leur état et les conditions sont précisés.', Icons.compare_arrows_rounded),
          ('Accord des deux membres', 'Chacun accepte explicitement les mêmes conditions. Une modification impose un nouvel accord.', Icons.how_to_reg_outlined),
          ('Préparation du rendez-vous', 'Les deux membres confirment leur disponibilité et la préparation des biens.', Icons.event_available_outlined),
          ('Remise et confirmation', 'Chacun confirme la réception du bien attendu, puis la réalisation de l’échange.', Icons.task_alt_outlined),
        ];
    var step = 0;
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => Dialog(
          backgroundColor: const Color(0xFFFFFCF7),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          child: Padding(padding: const EdgeInsets.all(21), child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(child: Text(circular ? 'SWAP CIRCULAIRE' : 'SWAP DIRECT', style: const TextStyle(color: _coral, fontSize: 9, letterSpacing: 1.3, fontWeight: FontWeight.w900))),
              IconButton(onPressed: () => Navigator.pop(dialogContext), icon: const Icon(Icons.close_rounded, color: _muted)),
            ]),
            Text(circular ? '$participantCount participants' : '2 participants', style: const TextStyle(color: _ink, fontSize: 21, fontWeight: FontWeight.w900)),
            const SizedBox(height: 16),
            Row(children: List.generate(4, (index) => Expanded(child: Container(height: 4, margin: EdgeInsets.only(right: index == 3 ? 0 : 5), decoration: BoxDecoration(color: index <= step ? _teal : _line, borderRadius: BorderRadius.circular(5)))))),
            const SizedBox(height: 21),
            Container(width: 54, height: 54, decoration: BoxDecoration(color: const Color(0xFFE8ECE8), borderRadius: BorderRadius.circular(16)), child: Icon(steps[step].$3, color: _teal, size: 27)),
            const SizedBox(height: 16),
            Text('ÉTAPE ${step + 1} / 4', style: const TextStyle(color: _coral, fontSize: 9, letterSpacing: 1.2, fontWeight: FontWeight.w900)),
            const SizedBox(height: 6),
            Text(steps[step].$1, style: const TextStyle(color: _ink, fontSize: 18, fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            Text(steps[step].$2, style: const TextStyle(color: _muted, fontSize: 12, height: 1.5)),
            const SizedBox(height: 17),
            Container(padding: const EdgeInsets.all(11), decoration: BoxDecoration(color: _paper, borderRadius: BorderRadius.circular(11)), child: const Text('Démonstration hors ligne : aucun bien n’est réservé et aucune opération réelle n’est déclenchée.', style: TextStyle(color: _muted, fontSize: 10, height: 1.4))),
            const SizedBox(height: 16),
            Row(children: [
              if (step > 0) Expanded(child: OutlinedButton(onPressed: () => setDialogState(() => step--), child: const Text('Retour'))),
              if (step > 0) const SizedBox(width: 8),
              Expanded(flex: 2, child: FilledButton(
                onPressed: () {
                  if (step < 3) {
                    setDialogState(() => step++);
                  } else {
                    Navigator.pop(dialogContext);
                    _showInfo('Parcours terminé', 'Vous avez parcouru les quatre étapes du SWAP. Dans la version connectée, chaque accord et chaque confirmation seront enregistrés individuellement.');
                  }
                },
                style: FilledButton.styleFrom(backgroundColor: _teal, foregroundColor: Colors.white),
                child: Text(step == 3 ? 'Terminer' : 'Continuer'),
              )),
            ]),
          ])),
        ),
      ),
    );
  }

  Future<void> _showSettings() async {
    await showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (context, setDialogState) => AlertDialog(
          backgroundColor: const Color(0xFFFFFCF7),
          title: const Text('Réglages de TROC', style: TextStyle(color: _ink, fontWeight: FontWeight.w900)),
          content: SwitchListTile(
            contentPadding: EdgeInsets.zero,
            value: _soundEnabled,
            activeThumbColor: _teal,
            title: const Text('Sons de navigation', style: TextStyle(color: _ink, fontWeight: FontWeight.w700)),
            subtitle: const Text('Petit son discret lors du changement d’onglet.', style: TextStyle(color: _muted, fontSize: 11)),
            onChanged: (enabled) {
              setState(() => _soundEnabled = enabled);
              setDialogState(() {});
              if (enabled) SystemSound.play(SystemSoundType.click);
            },
          ),
          actions: [TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Fermer'))],
        ),
      ),
    );
  }

  void _showInfo(String title, String message) {
    showDialog<void>(context: context, builder: (context) => AlertDialog(
      backgroundColor: const Color(0xFFFFFCF7),
      title: Text(title, style: const TextStyle(color: _ink, fontWeight: FontWeight.w900)),
      content: Text(message, style: const TextStyle(color: _muted, height: 1.45)),
      actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Fermer', style: TextStyle(color: _coral)))],
    ));
  }
}

class _CategoryPill extends StatelessWidget {
  const _CategoryPill({required this.label, this.selected = false});
  final String label;
  final bool selected;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 8),
    decoration: BoxDecoration(color: selected ? const Color(0xFF263E49) : const Color(0xFFECE8DF), borderRadius: BorderRadius.circular(20)),
    child: Text(label, style: TextStyle(color: selected ? Colors.white : const Color(0xFF77736C), fontSize: 10, fontWeight: FontWeight.w700)),
  );
}

class _ListingTile extends StatelessWidget {
  const _ListingTile({required this.title, required this.category, required this.city, required this.wanted, required this.icon, required this.background, required this.foreground, required this.imageUrl, required this.onTap});
  final String title, category, city, wanted, imageUrl;
  final IconData icon;
  final Color background, foreground;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(17),
    child: Container(
      margin: const EdgeInsets.only(bottom: 11),
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(color: const Color(0xFFFFFCF7), borderRadius: BorderRadius.circular(17), border: Border.all(color: const Color(0xFFE7E1D7))),
      child: Row(children: [
        ClipRRect(
          key: ValueKey('listing-photo-$title'),
          borderRadius: BorderRadius.circular(13),
          child: Image.network(
            imageUrl,
            width: 83,
            height: 83,
            fit: BoxFit.cover,
            frameBuilder: (context, child, frame, wasSynchronouslyLoaded) =>
              wasSynchronouslyLoaded ? child : AnimatedOpacity(
                opacity: frame == null ? 0 : 1,
                duration: const Duration(milliseconds: 220),
                child: child,
              ),
            errorBuilder: (context, error, stackTrace) => Container(
              width: 83,
              height: 83,
              color: background,
              alignment: Alignment.center,
              child: Icon(icon, color: foreground, size: 35),
            ),
          ),
        ),
        const SizedBox(width: 13),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(category.toUpperCase(), style: const TextStyle(color: Color(0xFF9A9286), fontSize: 8, letterSpacing: .8, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text(title, style: const TextStyle(color: Color(0xFF20272B), fontSize: 14, fontWeight: FontWeight.w900)),
          const SizedBox(height: 4),
          Row(children: [const Icon(Icons.location_on_outlined, size: 11, color: Color(0xFF77736C)), const SizedBox(width: 2), Text(city, style: const TextStyle(color: Color(0xFF77736C), fontSize: 9))]),
          const SizedBox(height: 6),
          Text(wanted, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFFC65D47), fontSize: 10, fontWeight: FontWeight.w700)),
        ])),
        const Icon(Icons.chevron_right_rounded, color: Color(0xFF9A9286), size: 20),
      ]),
    ),
  );
}

class _SwapOption extends StatelessWidget {
  const _SwapOption({required this.eyebrow, required this.title, required this.description, required this.people, required this.accent, required this.icon, required this.onTap});
  final String eyebrow, title, description, people;
  final Color accent;
  final IconData icon;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(16),
    child: Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(color: const Color(0xFFFFFCF7), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE7E1D7))),
      child: Row(children: [
        Container(width: 44, height: 44, decoration: BoxDecoration(color: accent.withValues(alpha: .11), borderRadius: BorderRadius.circular(13)), child: Icon(icon, color: accent, size: 22)),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(eyebrow, style: TextStyle(color: accent, fontSize: 8, letterSpacing: .9, fontWeight: FontWeight.w900)),
          const SizedBox(height: 3),
          Text(title, style: const TextStyle(color: Color(0xFF20272B), fontSize: 14, fontWeight: FontWeight.w900)),
          const SizedBox(height: 3),
          Text(description, style: const TextStyle(color: Color(0xFF77736C), fontSize: 10, height: 1.35)),
          const SizedBox(height: 5),
          Text(people, style: const TextStyle(color: Color(0xFF77736C), fontSize: 9, fontWeight: FontWeight.w700)),
          const SizedBox(height: 7),
          const Text('Parcourir les étapes', style: TextStyle(color: Color(0xFFC65D47), fontSize: 10, fontWeight: FontWeight.w800)),
        ])),
        const Icon(Icons.arrow_forward_ios_rounded, color: Color(0xFF9A9286), size: 14),
      ]),
    ),
  );
}

class _ActivityCard extends StatelessWidget {
  const _ActivityCard({required this.title, required this.detail, required this.status, required this.progress, required this.color, required this.icon});
  final String title, detail, status;
  final double progress;
  final Color color;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 10),
    padding: const EdgeInsets.all(15),
    decoration: BoxDecoration(color: const Color(0xFFFFFCF7), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE7E1D7))),
    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Container(width: 37, height: 37, decoration: BoxDecoration(color: color.withValues(alpha: .12), borderRadius: BorderRadius.circular(11)), child: Icon(icon, color: color, size: 19)),
        const SizedBox(width: 10),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: const TextStyle(color: Color(0xFF20272B), fontSize: 12, fontWeight: FontWeight.w900)),
          const SizedBox(height: 3),
          Text(detail, style: const TextStyle(color: Color(0xFF77736C), fontSize: 10)),
        ])),
        Text(status, style: TextStyle(color: color, fontSize: 9, fontWeight: FontWeight.w800)),
      ]),
      const SizedBox(height: 13),
      ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: progress, minHeight: 4, backgroundColor: const Color(0xFFECE8DF), color: color)),
    ]),
  );
}

class _LoanCard extends StatelessWidget {
  const _LoanCard({required this.title, required this.detail, required this.icon, required this.color});
  final String title, detail;
  final IconData icon;
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 11),
    padding: const EdgeInsets.all(17),
    decoration: BoxDecoration(color: const Color(0xFFFFFCF7), borderRadius: BorderRadius.circular(17), border: Border.all(color: const Color(0xFFE7E1D7))),
    child: Row(children: [
      Container(width: 46, height: 46, decoration: BoxDecoration(color: color.withValues(alpha: .11), borderRadius: BorderRadius.circular(14)), child: Icon(icon, color: color, size: 23)),
      const SizedBox(width: 13),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, style: const TextStyle(color: Color(0xFF20272B), fontSize: 14, fontWeight: FontWeight.w900)),
        const SizedBox(height: 4),
        Text(detail, style: const TextStyle(color: Color(0xFF77736C), fontSize: 11, height: 1.4)),
      ])),
    ]),
  );
}

class _FlowLine extends StatelessWidget {
  const _FlowLine();
  @override
  Widget build(BuildContext context) => Container(height: 1.5, margin: const EdgeInsets.only(bottom: 19), color: const Color(0xFFB9B2A6));
}
