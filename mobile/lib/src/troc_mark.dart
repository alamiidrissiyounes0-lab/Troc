import 'package:flutter/material.dart';

/// TROC's official mark, traced from the approved brand presentation.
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
    height: size * 195 / 275,
    child: CustomPaint(
      painter: _TrocMarkPainter(color, secondaryColor),
    ),
  );
}

class _TrocMarkPainter extends CustomPainter {
  const _TrocMarkPainter(this.green, this.clay);

  final Color green;
  final Color clay;

  static const _greenUpper = <Offset>[
    Offset(26,87), Offset(25,94), Offset(28,100), Offset(36,100),
    Offset(49,107), Offset(53,106), Offset(68,80), Offset(84,63),
    Offset(99,55), Offset(116,54), Offset(136,62), Offset(152,77),
    Offset(159,93), Offset(155,110), Offset(161,119), Offset(170,123),
    Offset(181,122), Offset(190,111), Offset(195,96), Offset(192,73),
    Offset(174,45), Offset(149,25), Offset(128,17), Offset(115,15),
    Offset(86,19), Offset(58,36), Offset(38,60),
  ];
  static const _greenLower = <Offset>[
    Offset(37,140), Offset(39,148), Offset(51,162), Offset(71,173),
    Offset(80,175), Offset(97,175), Offset(110,171), Offset(120,165),
    Offset(120,162), Offset(104,145), Offset(93,148), Offset(85,148),
    Offset(75,145), Offset(68,141), Offset(60,133), Offset(53,122),
    Offset(49,132), Offset(44,137),
  ];
  static const _clayLower = <Offset>[
    Offset(96,95), Offset(96,109), Offset(105,131), Offset(116,145),
    Offset(135,161), Offset(151,169), Offset(166,173), Offset(194,173),
    Offset(218,165), Offset(240,148), Offset(255,125), Offset(254,118),
    Offset(245,117), Offset(231,108), Offset(222,121), Offset(210,132),
    Offset(192,139), Offset(178,139), Offset(156,131), Offset(139,116),
    Offset(132,101), Offset(135,83), Offset(129,75), Offset(119,71),
    Offset(111,72), Offset(100,84),
  ];
  static const _clayUpper = <Offset>[
    Offset(170,26), Offset(169,28), Offset(182,41), Offset(188,50),
    Offset(202,50), Offset(208,52), Offset(222,64), Offset(227,73),
    Offset(229,85), Offset(234,90), Offset(246,81), Offset(256,81),
    Offset(256,70), Offset(248,50), Offset(242,41), Offset(225,26),
    Offset(215,21), Offset(201,18), Offset(183,20),
  ];

  @override
  void paint(Canvas canvas, Size size) {
    canvas.save();
    canvas.scale(size.width / 275, size.height / 195);
    final greenPaint = Paint()..color = green;
    final clayPaint = Paint()..color = clay;
    canvas.drawPath(Path()..addPolygon(_greenUpper, true), greenPaint);
    canvas.drawPath(Path()..addPolygon(_clayUpper, true), clayPaint);
    canvas.drawPath(Path()..addPolygon(_greenLower, true), greenPaint);
    canvas.drawPath(Path()..addPolygon(_clayLower, true), clayPaint);
    canvas.drawCircle(const Offset(33, 120), 12.5, greenPaint);
    canvas.drawCircle(const Offset(253, 108), 12.5, greenPaint);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _TrocMarkPainter oldDelegate) =>
      oldDelegate.green != green || oldDelegate.clay != clay;
}
