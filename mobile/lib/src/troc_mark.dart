import 'package:flutter/material.dart';

/// TROC mark traced from the approved brand presentation.
/// The green and terracotta loops interlock and retain the two terminal dots.
class TrocMark extends StatelessWidget {
  const TrocMark({
    super.key,
    this.color = const Color(0xFF244B3F),
    this.secondaryColor = const Color(0xFFB9654B),
    this.size = 28,
  });

  final Color color;
  final Color secondaryColor;
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: size,
    height: size * 195 / 310,
    child: CustomPaint(
      painter: _TrocMarkPainter(color, secondaryColor),
    ),
  );
}

class _TrocMarkPainter extends CustomPainter {
  const _TrocMarkPainter(this.green, this.clay);

  final Color green;
  final Color clay;

  static const _greenShapes = <List<Offset>>[
    <Offset>[
      Offset(56, 101),
      Offset(55, 110),
      Offset(58, 115),
      Offset(65, 114),
      Offset(78, 122),
      Offset(81, 122),
      Offset(87, 117),
      Offset(99, 93),
      Offset(113, 78),
      Offset(129, 70),
      Offset(144, 68),
      Offset(146, 70),
      Offset(156, 72),
      Offset(171, 80),
      Offset(182, 91),
      Offset(187, 103),
      Offset(189, 104),
      Offset(188, 117),
      Offset(185, 126),
      Offset(187, 130),
      Offset(194, 136),
      Offset(200, 138),
      Offset(210, 138),
      Offset(219, 128),
      Offset(225, 112),
      Offset(225, 99),
      Offset(222, 88),
      Offset(216, 76),
      Offset(211, 71),
      Offset(209, 66),
      Offset(205, 63),
      Offset(205, 61),
      Offset(195, 51),
      Offset(193, 51),
      Offset(190, 47),
      Offset(180, 42),
      Offset(179, 40),
      Offset(162, 33),
      Offset(145, 30),
      Offset(122, 32),
      Offset(103, 40),
      Offset(96, 46),
      Offset(94, 46),
      Offset(79, 60),
      Offset(79, 62),
      Offset(72, 69),
      Offset(72, 71),
      Offset(66, 78),
    ],
    <Offset>[
      Offset(67, 156),
      Offset(67, 159),
      Offset(73, 167),
      Offset(73, 169),
      Offset(82, 178),
      Offset(84, 178),
      Offset(91, 184),
      Offset(104, 189),
      Offset(127, 190),
      Offset(140, 186),
      Offset(149, 181),
      Offset(151, 178),
      Offset(133, 160),
      Offset(122, 163),
      Offset(116, 163),
      Offset(100, 158),
      Offset(90, 149),
      Offset(84, 137),
      Offset(79, 147),
    ],
    <Offset>[
      Offset(58, 123),
      Offset(54, 125),
      Offset(50, 131),
      Offset(50, 140),
      Offset(53, 143),
      Offset(53, 145),
      Offset(55, 145),
      Offset(58, 148),
      Offset(67, 148),
      Offset(71, 146),
      Offset(75, 141),
      Offset(75, 131),
      Offset(73, 127),
      Offset(67, 123),
    ],
    <Offset>[
      Offset(273, 105),
      Offset(269, 110),
      Offset(269, 118),
      Offset(271, 122),
      Offset(278, 126),
      Offset(287, 125),
      Offset(292, 119),
      Offset(291, 108),
      Offset(284, 103),
      Offset(277, 103),
    ],
  ];
  static const _clayShapes = <List<Offset>>[
    <Offset>[
      Offset(127, 108),
      Offset(126, 121),
      Offset(128, 130),
      Offset(135, 145),
      Offset(142, 155),
      Offset(156, 169),
      Offset(177, 182),
      Offset(193, 187),
      Offset(223, 188),
      Offset(241, 183),
      Offset(251, 178),
      Offset(260, 170),
      Offset(262, 170),
      Offset(273, 159),
      Offset(273, 157),
      Offset(277, 154),
      Offset(285, 139),
      Offset(285, 135),
      Offset(283, 133),
      Offset(278, 134),
      Offset(277, 132),
      Offset(272, 131),
      Offset(262, 123),
      Offset(258, 126),
      Offset(253, 135),
      Offset(239, 148),
      Offset(224, 154),
      Offset(206, 154),
      Offset(187, 147),
      Offset(171, 134),
      Offset(165, 125),
      Offset(162, 117),
      Offset(162, 107),
      Offset(165, 99),
      Offset(162, 93),
      Offset(157, 89),
      Offset(147, 86),
      Offset(140, 88),
      Offset(131, 98),
    ],
    <Offset>[
      Offset(200, 42),
      Offset(200, 44),
      Offset(219, 65),
      Offset(233, 65),
      Offset(246, 72),
      Offset(256, 85),
      Offset(260, 97),
      Offset(260, 102),
      Offset(262, 104),
      Offset(275, 96),
      Offset(286, 95),
      Offset(284, 79),
      Offset(277, 64),
      Offset(270, 54),
      Offset(256, 42),
      Offset(249, 38),
      Offset(236, 34),
      Offset(218, 34),
      Offset(208, 37),
    ],
  ];

  static Path _smoothClosed(List<Offset> points) {
    final first = points.first;
    final last = points.last;
    final path = Path()
      ..moveTo((last.dx + first.dx) / 2, (last.dy + first.dy) / 2);
    for (var i = 0; i < points.length; i++) {
      final point = points[i];
      final next = points[(i + 1) % points.length];
      path.quadraticBezierTo(
        point.dx,
        point.dy,
        (point.dx + next.dx) / 2,
        (point.dy + next.dy) / 2,
      );
    }
    return path..close();
  }

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 310, size.height / 195);
    final greenPaint = Paint()..color = green;
    final clayPaint = Paint()..color = clay;
    for (final shape in _greenShapes) {
      canvas.drawPath(_smoothClosed(shape), greenPaint);
    }
    for (final shape in _clayShapes) {
      canvas.drawPath(_smoothClosed(shape), clayPaint);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _TrocMarkPainter oldDelegate) =>
      oldDelegate.green != green || oldDelegate.clay != clay;
}
