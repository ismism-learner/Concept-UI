/**
 * Handles the context menu for nodes.
 */
export class ContextMenu {
    constructor(engine) {
        this.engine = engine;
        this.domElement = null;

        // Bind global click to close menu
        document.addEventListener('click', () => this.hide());
    }

    show(x, y, node) {
        this.hide(); // Close existing

        this.domElement = document.createElement('div');
        this.domElement.className = 'context-menu';
        this.domElement.style.position = 'absolute';
        this.domElement.style.left = `${x}px`;
        this.domElement.style.top = `${y}px`;
        this.domElement.style.zIndex = '1000';
        this.domElement.style.backgroundColor = '#333';
        this.domElement.style.border = '1px solid #555';
        this.domElement.style.borderRadius = '4px';
        this.domElement.style.padding = '5px 0';
        this.domElement.style.minWidth = '150px';
        this.domElement.style.boxShadow = '0 2px 10px rgba(0,0,0,0.5)';

        const createItem = (text, callback) => {
            const item = document.createElement('div');
            item.innerText = text;
            item.style.padding = '8px 16px';
            item.style.color = '#eee';
            item.style.fontSize = '14px';
            item.style.cursor = 'pointer';
            item.onmouseover = () => item.style.backgroundColor = '#444';
            item.onmouseout = () => item.style.backgroundColor = 'transparent';

            item.addEventListener('click', (e) => {
                e.stopPropagation();
                callback();
                this.hide();
            });
            return item;
        };

        this.domElement.appendChild(createItem('Add Input', () => node.addInput()));
        this.domElement.appendChild(createItem('Remove Input', () => node.removeInput()));
        this.domElement.appendChild(document.createElement('hr'));
        this.domElement.appendChild(createItem('Add Output', () => node.addOutput()));
        this.domElement.appendChild(createItem('Remove Output', () => node.removeOutput()));

        this.domElement.appendChild(document.createElement('hr'));

        // Animation Options
        const applyAnim = (mode) => {
            // If the right-clicked node is selected, apply to all selected nodes
            // Otherwise apply only to this node
            const nodesToApply = (node.selected && this.engine.nodes.some(n => n.selected && n !== node))
                                 ? this.engine.nodes.filter(n => n.selected)
                                 : [node];

            if (mode === 'static') this.engine.animator.applyStatic(nodesToApply);
            if (mode === 'circle') this.engine.animator.applyCircle(nodesToApply);
            if (mode === 'random') this.engine.animator.applyRandom(nodesToApply);
            if (mode === 'infinity') this.engine.animator.applyInfinity(nodesToApply);
            if (mode === 'central') this.engine.animator.applyCentral(nodesToApply);
        };

        this.domElement.appendChild(createItem('Anim: Static', () => applyAnim('static')));
        this.domElement.appendChild(createItem('Anim: Circle', () => applyAnim('circle')));
        this.domElement.appendChild(createItem('Anim: Random', () => applyAnim('random')));
        this.domElement.appendChild(createItem('Anim: Infinity', () => applyAnim('infinity')));
        this.domElement.appendChild(createItem('Anim: Central', () => applyAnim('central')));

        document.body.appendChild(this.domElement);
    }

    hide() {
        if (this.domElement && this.domElement.parentNode) {
            this.domElement.parentNode.removeChild(this.domElement);
        }
        this.domElement = null;
    }
}
