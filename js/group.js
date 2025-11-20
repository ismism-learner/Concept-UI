export class Group {
    constructor(nodes = [], title = "New Group") {
        this.id = crypto.randomUUID();
        this.nodes = nodes; // Array of Node objects
        this.title = title;
        this.color = 'rgba(100, 100, 100, 0.3)';
        this.collapsedColor = '#4a6';
        this.textColor = '#fff';
        this.bounds = { x: 0, y: 0, w: 100, h: 100 };
        this.padding = 20;

        this.computeBounds();
    }

    computeBounds() {
        if (this.nodes.length === 0) return;

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        this.nodes.forEach(node => {
            minX = Math.min(minX, node.x);
            minY = Math.min(minY, node.y);
            maxX = Math.max(maxX, node.x + node.width);
            maxY = Math.max(maxY, node.y + node.height);
        });

        this.bounds = {
            x: minX - this.padding,
            y: minY - this.padding - 30, // Extra top space for title
            w: (maxX - minX) + this.padding * 2,
            h: (maxY - minY) + this.padding * 2 + 30
        };
    }

    render(ctx, zoom) {
        // Recompute bounds every frame to follow moving nodes (inefficient but accurate for dragging)
        // Optimization: Only recompute when nodes move
        this.computeBounds();

        // LOD Logic
        const LOD_THRESHOLD = 0.4;

        if (zoom < LOD_THRESHOLD) {
            // Collapsed View
            ctx.fillStyle = this.collapsedColor;
            ctx.beginPath();
            ctx.roundRect(this.bounds.x, this.bounds.y, this.bounds.w, this.bounds.h, 16);
            ctx.fill();

            // Big Title
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 48px Segoe UI';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.title, this.bounds.x + this.bounds.w/2, this.bounds.y + this.bounds.h/2);

            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
        } else {
            // Container View
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.roundRect(this.bounds.x, this.bounds.y, this.bounds.w, this.bounds.h, 16);
            ctx.fill();

            // Header strip
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.roundRect(this.bounds.x, this.bounds.y, this.bounds.w, 40, [16, 16, 0, 0]);
            ctx.fill();

            // Title
            ctx.fillStyle = this.textColor;
            ctx.font = 'bold 24px Segoe UI';
            ctx.fillText(this.title, this.bounds.x + 15, this.bounds.y + 30);
        }
    }

    isPointInside(x, y) {
        return x >= this.bounds.x && x <= this.bounds.x + this.bounds.w &&
               y >= this.bounds.y && y <= this.bounds.y + this.bounds.h;
    }

    isPointInHeader(x, y) {
        return x >= this.bounds.x && x <= this.bounds.x + this.bounds.w &&
               y >= this.bounds.y && y <= this.bounds.y + 40;
    }
}
