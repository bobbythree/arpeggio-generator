// Capture the initiating pointer on its original element. Hit-testing again during
// movement would allow another sprite to steal the gesture when they overlap.
export function enableDrag(element, { pick, begin, move, end }) {
    let gesture;
    element.addEventListener('pointerdown', event => {
        if (gesture || !event.isPrimary || event.button !== 0) return;
        const target = pick(event);
        if (!target) return;
        element.setPointerCapture(event.pointerId);
        gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, target, moving: false };
    });

    element.addEventListener('pointermove', event => {
        if (gesture?.id !== event.pointerId) return;
        if (!gesture.moving) {
            if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 4) return;
            gesture.moving = true;
            begin(gesture.target);
        }
        move(gesture.target, event);
    });

    function finish(event) {
        if (gesture?.id !== event.pointerId) return;
        const { target, moving } = gesture;
        gesture = null;
        end(target, event, moving, event.type !== 'pointerup');
    }
    element.addEventListener('pointerup', finish);
    element.addEventListener('pointercancel', finish);
    element.addEventListener('lostpointercapture', finish);
    return () => {
        if (gesture) element.releasePointerCapture(gesture.id);
        gesture = null;
    };
}
