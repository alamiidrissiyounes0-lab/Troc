import 'package:flutter/material.dart';

/// A proprietary abstract exchange mark: two calm paths meeting in a loop.
/// It is deliberately non-literal and contains no heritage or architectural motif.
class TrocMark extends StatelessWidget {
  const TrocMark({super.key, this.color = const Color(0xFF244B3F), this.size = 28});
  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox(
    width: size,
    height: size,
    child: CustomPaint(painter: _TrocMarkPainter(color)),
  );
}

class _TrocMarkPainter extends CustomPainter {
  const _TrocMarkPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * .075
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final node = Paint()..color = color;
    final w = size.width;
    final h = size.height;

    final upperRoute = Path()
      ..moveTo(w * .17, h * .38)
      ..cubicTo(w * .28, h * .02, w * .72, h * .02, w * .83, h * .38);
    final lowerRoute = Path()
      ..moveTo(w * .83, h * .62)
      ..cubicTo(w * .72, h * .98, w * .28, h * .98, w * .17, h * .62);

    canvas.drawPath(upperRoute, stroke);
    canvas.drawPath(lowerRoute, stroke);
    canvas.drawCircle(Offset(w * .17, h * .38), w * .085, node);
    canvas.drawCircle(Offset(w * .83, h * .62), w * .085, node);
  }

  @override
  bool shouldRepaint(covariant _TrocMarkPainter oldDelegate) => oldDelegate.color != color;
}
