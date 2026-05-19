// Disable scroll wheel on number inputs globally
document.addEventListener('wheel', function (e) {
    if (document.activeElement.type === 'number') {
        document.activeElement.blur();
    }
}, { passive: false });
