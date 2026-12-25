import 'package:flutter/material.dart';

/// Official TROC mark: two interlocking exchange paths in forest green and clay.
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
    height: size,
    child: CustomPaint(
      painter: _TrocMarkPainter(color, secondaryColor),
    ),
  );
}

class _TrocMarkPainter extends CustomPainter {
  const _TrocMarkPainter(this.green, this.clay);

  final Color green;
  final Color clay;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;
    final stroke = w * .17;
    final greenPaint = Paint()
      ..color = green
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final clayPaint = Paint()
      ..color = clay
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    // Left-hand loop: a soft, open C that turns toward the centre.
    final greenRoute = Path()
      ..moveTo(w * .20, h * .55)
      ..cubicTo(w * .05, h * .43, w * .15, h * .12, w * .39, h * .12)
      ..cubicTo(w * .58, h * .12, w * .68, h * .31, w * .57, h * .45)
      ..cubicTo(w * .52, h * .52, w * .45, h * .55, w * .39, h * .55);

    // Right-hand loop: the terracotta route interlocks with the green one.
    final clayRoute = Path()
      ..moveTo(w * .43, h * .62)
      ..cubicTo(w * .53, h * .48, w * .65, h * .43, w * .76, h * .49)
      ..cubicTo(w * .96, h * .59, w * .88, h * .88, w * .65, h * .88)
      ..cubicTo(w * .48, h * .88, w * .38, h * .76, w * .43, h * .62);

    canvas.drawPath(greenRoute, greenPaint);
    canvas.drawPath(clayRoute, clayPaint);
    canvas.drawCircle(Offset(w * .13, h * .57), stroke * .52, Paint()..color = green);
    canvas.drawCircle(Offset(w * .86, h * .40), stroke * .52, Paint()..color = clay);
  }

  @override
  bool shouldRepaint(covariant _TrocMarkPainter oldDelegate) =>
      oldDelegate.green != green || oldDelegate.clay != clay;
}
