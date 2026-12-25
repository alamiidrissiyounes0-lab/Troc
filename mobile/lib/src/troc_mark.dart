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
      Offset(40, 88.5),
      Offset(39, 97.5),
      Offset(42, 102.5),
      Offset(49, 101.5),
      Offset(62, 109.5),
      Offset(65, 109.5),
      Offset(71, 104.5),
      Offset(83, 80.5),
      Offset(97, 65.5),
      Offset(113, 57.5),
      Offset(128, 55.5),
      Offset(130, 57.5),
      Offset(140, 59.5),
      Offset(155, 67.5),
      Offset(166, 78.5),
      Offset(171, 90.5),
      Offset(173, 91.5),
      Offset(172, 104.5),
      Offset(169, 113.5),
      Offset(171, 117.5),
      Offset(178, 123.5),
      Offset(184, 125.5),
      Offset(194, 125.5),
      Offset(203, 115.5),
      Offset(209, 99.5),
      Offset(209, 86.5),
      Offset(206, 75.5),
      Offset(200, 63.5),
      Offset(195, 58.5),
      Offset(193, 53.5),
      Offset(189, 50.5),
      Offset(189, 48.5),
      Offset(179, 38.5),
      Offset(177, 38.5),
      Offset(174, 34.5),
      Offset(164, 29.5),
      Offset(163, 27.5),
      Offset(146, 20.5),
      Offset(129, 17.5),
      Offset(106, 19.5),
      Offset(87, 27.5),
      Offset(80, 33.5),
      Offset(78, 33.5),
      Offset(63, 47.5),
      Offset(63, 49.5),
      Offset(56, 56.5),
      Offset(56, 58.5),
      Offset(50, 65.5),
    ],
    <Offset>[
      Offset(51, 143.5),
      Offset(51, 146.5),
      Offset(57, 154.5),
      Offset(57, 156.5),
      Offset(66, 165.5),
      Offset(68, 165.5),
      Offset(75, 171.5),
      Offset(88, 176.5),
      Offset(111, 177.5),
      Offset(124, 173.5),
      Offset(133, 168.5),
      Offset(135, 165.5),
      Offset(117, 147.5),
      Offset(106, 150.5),
      Offset(100, 150.5),
      Offset(84, 145.5),
      Offset(74, 136.5),
      Offset(68, 124.5),
      Offset(63, 134.5),
    ],
    <Offset>[
      Offset(42, 110.5),
      Offset(38, 112.5),
      Offset(34, 118.5),
      Offset(34, 127.5),
      Offset(37, 130.5),
      Offset(37, 132.5),
      Offset(39, 132.5),
      Offset(42, 135.5),
      Offset(51, 135.5),
      Offset(55, 133.5),
      Offset(59, 128.5),
      Offset(59, 118.5),
      Offset(57, 114.5),
      Offset(51, 110.5),
    ],
    <Offset>[
      Offset(257, 92.5),
      Offset(253, 97.5),
      Offset(253, 105.5),
      Offset(255, 109.5),
      Offset(262, 113.5),
      Offset(271, 112.5),
      Offset(276, 106.5),
      Offset(275, 95.5),
      Offset(268, 90.5),
      Offset(261, 90.5),
    ],
  ];
  static const _clayShapes = <List<Offset>>[
    <Offset>[
      Offset(111, 95.5),
      Offset(110, 108.5),
      Offset(112, 117.5),
      Offset(119, 132.5),
      Offset(126, 142.5),
      Offset(140, 156.5),
      Offset(161, 169.5),
      Offset(177, 174.5),
      Offset(207, 175.5),
      Offset(225, 170.5),
      Offset(235, 165.5),
      Offset(244, 157.5),
      Offset(246, 157.5),
      Offset(257, 146.5),
      Offset(257, 144.5),
      Offset(261, 141.5),
      Offset(269, 126.5),
      Offset(269, 122.5),
      Offset(267, 120.5),
      Offset(262, 121.5),
      Offset(261, 119.5),
      Offset(256, 118.5),
      Offset(246, 110.5),
      Offset(242, 113.5),
      Offset(237, 122.5),
      Offset(223, 135.5),
      Offset(208, 141.5),
      Offset(190, 141.5),
      Offset(171, 134.5),
      Offset(155, 121.5),
      Offset(149, 112.5),
      Offset(146, 104.5),
      Offset(146, 94.5),
      Offset(149, 86.5),
      Offset(146, 80.5),
      Offset(141, 76.5),
      Offset(131, 73.5),
      Offset(124, 75.5),
      Offset(115, 85.5),
    ],
    <Offset>[
      Offset(184, 29.5),
      Offset(184, 31.5),
      Offset(203, 52.5),
      Offset(217, 52.5),
      Offset(230, 59.5),
      Offset(240, 72.5),
      Offset(244, 84.5),
      Offset(244, 89.5),
      Offset(246, 91.5),
      Offset(259, 83.5),
      Offset(270, 82.5),
      Offset(268, 66.5),
      Offset(261, 51.5),
      Offset(254, 41.5),
      Offset(240, 29.5),
      Offset(233, 25.5),
      Offset(220, 21.5),
      Offset(202, 21.5),
      Offset(192, 24.5),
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
