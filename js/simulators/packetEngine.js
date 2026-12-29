/**
 * DEV. SAHIL - NETWORKING STUDIO
 * Global Motion & Animated Packet Engine
 */
(function() {
  window.PacketEngine = {
    isPaused: false,
    speed: 1.0,
    activePackets: new Set(),

    togglePause: function() {
      this.isPaused = !this.isPaused;
      document.getElementById('app').classList.toggle('motion-paused', this.isPaused);
      for (const movement of this.activePackets) {
        if (this.isPaused) movement.pause();
        else movement.play();
      }
      return this.isPaused;
    },

    /**
     * Spawns an animated packet flying between two DOM elements
     */
    animatePacket: function(sourceEl, targetEl, containerEl, options = {}) {
      if (!sourceEl || !targetEl || !containerEl || this.isPaused) return;

      const sourceRect = sourceEl.getBoundingClientRect();
      const targetRect = targetEl.getBoundingClientRect();
      const containerRect = containerEl.getBoundingClientRect();

      const startX = sourceRect.left + sourceRect.width / 2 - containerRect.left;
      const startY = sourceRect.top + sourceRect.height / 2 - containerRect.top;
      const endX = targetRect.left + targetRect.width / 2 - containerRect.left;
      const endY = targetRect.top + targetRect.height / 2 - containerRect.top;

      const packet = document.createElement('div');
      packet.className = 'flying-packet' + (options.malicious ? ' malicious' : '');
      if (options.label) {
        packet.title = options.label;
      }
      packet.style.left = `${startX}px`;
      packet.style.top = `${startY}px`;

      containerEl.appendChild(packet);

      const duration = (options.duration || 1000) / this.speed;
      const movement = packet.animate([
        { translate: '0px 0px' },
        { translate: `${endX-startX}px ${endY-startY}px` }
      ], {duration, easing:'ease-in-out'});
      this.activePackets.add(movement);
      movement.onfinish = movement.oncancel = event => {
        this.activePackets.delete(movement);
        packet.remove();
        if (event.type==='finish' && containerEl.isConnected) options.onComplete?.();
      };
    }
  };
})();
