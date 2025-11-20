export class Link {
    constructor(fromNode, toNode, text = "", fromPort = 0, toPort = 0) {
        this.id = crypto.randomUUID();
        this.fromNode = fromNode;
        this.toNode = toNode;
        this.text = text;
        this.fromPort = fromPort; // Index of output port on fromNode
        this.toPort = toPort;     // Index of input port on toNode
        this.selected = false;
    }

    // Hit test for the link (simple distance check to line segments)
    isPointNear(x, y, tolerance = 10) {
        const start = this.fromNode.getPortPosition(false, this.fromPort); // Output
        const end = this.toNode.getPortPosition(true, this.toPort);        // Input

        // Distance point to line segment
        const A = x - start.x;
        const B = y - start.y;
        const C = end.x - start.x;
        const D = end.y - start.y;

        const dot = A * C + B * D;
        const len_sq = C * C + D * D;
        let param = -1;
        if (len_sq != 0) // in case of 0 length line
            param = dot / len_sq;

        let xx, yy;

        if (param < 0) {
            xx = start.x;
            yy = start.y;
        }
        else if (param > 1) {
            xx = end.x;
            yy = end.y;
        }
        else {
            xx = start.x + param * C;
            yy = start.y + param * D;
        }

        const dx = x - xx;
        const dy = y - yy;
        return (dx * dx + dy * dy) < tolerance * tolerance;
    }

    render(ctx) {
        const start = this.fromNode.getPortPosition(false, this.fromPort);
        const end = this.toNode.getPortPosition(true, this.toPort);

        ctx.beginPath();
        ctx.moveTo(start.x, start.y);

        // Cubic Bezier for nicer port connections
        const midX = (start.x + end.x) / 2;
        ctx.bezierCurveTo(midX, start.y, midX, end.y, end.x, end.y);

        ctx.strokeStyle = this.selected ? '#fff' : '#777';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw Text
        if (this.text) {
            // Estimate bezier midpoint (t=0.5)
            // B(t) = (1-t)^3 P0 + 3(1-t)^2 t P1 + 3(1-t) t^2 P2 + t^3 P3
            // P1 = (midX, start.y), P2 = (midX, end.y)
            const t = 0.5;
            const midX_CP = (start.x + end.x) / 2; // Control point X

            // Simplified for center t=0.5
            const textX = 0.125 * start.x + 0.375 * midX_CP + 0.375 * midX_CP + 0.125 * end.x;
            const textY = 0.125 * start.y + 0.375 * start.y + 0.375 * end.y + 0.125 * end.y;

            // Fallback to linear midpoint if bezier math is annoying, but the above is roughly correct
            // Simple Midpoint is often "Good Enough" visually for text
            const midX = (start.x + end.x) / 2;
            const midY = (start.y + end.y) / 2;

            ctx.fillStyle = '#1e1e1e';
            const width = ctx.measureText(this.text).width + 10;
            ctx.fillRect(midX - width/2, midY - 10, width, 20);

            ctx.fillStyle = '#aaa';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.text, midX, midY);
            ctx.textAlign = 'left'; // Reset
            ctx.textBaseline = 'alphabetic';
        }
    }
}
