/* =====================================================================
   ENGINE PETA INTERAKTIF & PERGERAKAN KARAKTER
   - Papan nama kayu seragam & presisi di tengah setiap lokasi
   - Status jelas: Terkunci (🔒), Sedang/Berikutnya (★), Selesai (✓)
   - Animasi pembukaan lokasi baru (unlock pop + kilau bintang)
   - Perjalanan perahu halus mengikuti jalur putih putus-putus
   ===================================================================== */

window.MapEngine = (function () {
  const activeAnimations = {};

  function samplePolyline(points, stepsPerSeg = 18) {
    if (!points || points.length < 2) return points || [];
    const out = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      for (let s = 0; s < stepsPerSeg; s++) {
        const t = s / stepsPerSeg;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (
          (2 * p1[0]) +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        );
        const y = 0.5 * (
          (2 * p1[1]) +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        );
        out.push([x, y]);
      }
    }
    out.push(points[points.length - 1]);
    return out;
  }

  function measurePolyline(pts) {
    const dists = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      dists.push(total);
    }
    return { pts, dists, total };
  }

  function pointAtDistance(measured, d) {
    const { pts, dists, total } = measured;
    if (d <= 0) return { x: pts[0][0], y: pts[0][1] };
    if (d >= total) return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
    for (let i = 1; i < dists.length; i++) {
      if (dists[i] >= d) {
        const span = dists[i] - dists[i - 1] || 1;
        const frac = (d - dists[i - 1]) / span;
        return {
          x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * frac,
          y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * frac
        };
      }
    }
    return { x: pts[pts.length - 1][0], y: pts[pts.length - 1][1] };
  }

  function getDockPos(config, nodeId) {
    if (nodeId === 0) return { x: config.startPos.x, y: config.startPos.y };
    const n = config.nodes.find(x => x.id === nodeId);
    if (!n) return { x: config.startPos.x, y: config.startPos.y };
    return {
      x: n.dockX !== undefined ? n.dockX : n.x,
      y: n.dockY !== undefined ? n.dockY : n.y
    };
  }

  function buildPathPoints(config, fromId, toId) {
    const startDock = getDockPos(config, fromId);
    const endDock = getDockPos(config, toId);
    if (fromId === toId) {
      return [[endDock.x, endDock.y]];
    }
    const step = toId > fromId ? 1 : -1;
    let combined = [];
    for (let cur = fromId; cur !== toId; cur += step) {
      const next = cur + step;
      const forwardKey = `${Math.min(cur, next)}-${Math.max(cur, next)}`;
      let seg = config.segments[forwardKey];
      if (!seg) {
        const a = cur === 0 ? config.startPos : config.nodes.find(x => x.id === cur);
        const b = next === 0 ? config.startPos : config.nodes.find(x => x.id === next);
        seg = [[a.x, a.y], [b.x, b.y]];
      } else if (step < 0) {
        seg = seg.slice().reverse();
      }
      const sampled = samplePolyline(seg, 14);
      if (combined.length > 0) sampled.shift();
      combined = combined.concat(sampled);
    }
    // Haluskan titik awal dan akhir ke posisi sandar perahu agar tidak menutupi papan
    if (combined.length >= 2) {
      combined[0] = [startDock.x, startDock.y];
      combined[combined.length - 1] = [endDock.x, endDock.y];
    }
    return combined;
  }

  function svgPathFromPoints(pts) {
    if (!pts.length) return "";
    return pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
  }

  function spawnSpark(trailLayer, x, y, count = 1, spread = 2.4) {
    if (!trailLayer) return;
    for (let i = 0; i < count; i++) {
      const sp = document.createElement("div");
      sp.className = "trail-spark";
      sp.style.left = `${x + (Math.random() - 0.5) * spread}%`;
      sp.style.top = `${y + (Math.random() - 0.5) * spread}%`;
      trailLayer.appendChild(sp);
      setTimeout(() => sp.remove(), 880);
    }
  }

  function renderMap({
    mapKey,
    config,
    svgEl,
    nodesEl,
    charEl,
    trailEl,
    viewportEl,
    currentPosId,
    completedIds,
    unlockedMaxId,
    justUnlockedId,
    isKuis,
    onNodeClick
  }) {
    // 1. Render jalur SVG
    svgEl.innerHTML = "";
    const ns = "http://www.w3.org/2000/svg";
    Object.keys(config.segments).forEach(key => {
      const [, b] = key.split("-").map(Number);
      const pts = samplePolyline(config.segments[key], 16);
      const d = svgPathFromPoints(pts);
      const isDoneLeg = completedIds.includes(b);
      const isNextLeg = b === unlockedMaxId && !completedIds.includes(b);

      const pathBg = document.createElementNS(ns, "path");
      pathBg.setAttribute("d", d);
      pathBg.setAttribute("fill", "none");
      pathBg.setAttribute("stroke", isDoneLeg ? "#ffe44d" : (isNextLeg ? "#ffffff" : "rgba(255,255,255,0.62)"));
      pathBg.setAttribute("stroke-width", isDoneLeg ? "1.08" : "0.78");
      pathBg.setAttribute("stroke-linecap", "round");
      pathBg.setAttribute("stroke-dasharray", isDoneLeg ? "2.4 1.6" : "1.8 1.5");
      pathBg.setAttribute("opacity", isDoneLeg ? "0.98" : "0.84");
      svgEl.appendChild(pathBg);
    });

    // 2. Render papan pulau dengan pelat kayu seragam di tengah setiap papan
    nodesEl.innerHTML = "";
    config.nodes.forEach(node => {
      const done = completedIds.includes(node.id);
      const unlocked = node.id <= unlockedMaxId || done;
      const isNext = node.id === unlockedMaxId && !done;
      const isJustUnlocked = unlocked && justUnlockedId === node.id && !done;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "map-node" +
        (isKuis ? " node-kuis" : "") +
        (done ? " is-completed" : "") +
        (!unlocked ? " is-locked" : "") +
        (isNext ? " is-next" : "") +
        (isJustUnlocked ? " is-unlocking" : "");
      btn.style.left = `${node.x}%`;
      btn.style.top = `${node.y}%`;
      btn.dataset.nodeId = node.id;
      btn.setAttribute("aria-label", `${node.short}: ${node.label.replace(/\n/g, " ")}`);

      const bp = node.badgePos || { top: "4%", right: "5%" };
      const lb = node.labelBox || { cx: 50, cy: 66 };
      const badgeHtml = done
        ? `<span class="map-node-badge badge-done" title="Selesai" style="top:${bp.top};right:${bp.right};">✓</span>`
        : (!unlocked
          ? `<span class="map-node-badge badge-lock" title="Terkunci" style="top:${bp.top};right:${bp.right};">🔒</span>`
          : `<span class="map-node-badge badge-next" title="Ayo ke sini!" style="top:${bp.top};right:${bp.right};">★</span>`);

      const lampHtml = (!isKuis && node.id === 5)
        ? `<div class="kuis-lamp-glow" aria-hidden="true"></div>`
        : "";

      btn.innerHTML = `
        <div class="map-node-img-wrap">
          <img class="plaque-img" src="${node.plaque}" alt="${node.short}" draggable="false" />
          ${lampHtml}
          <div class="map-sign-plate ${isKuis ? "plate-kuis" : ""}" style="left:${lb.cx}%;top:${lb.cy}%;">
            <span class="map-sign-text">${node.label.replace(/\n/g, "<br>")}</span>
          </div>
          ${badgeHtml}
        </div>
      `;

      btn.addEventListener("click", () => {
        onNodeClick(node, { done, unlocked, isNext });
      });

      nodesEl.appendChild(btn);

      if (isJustUnlocked) {
        setTimeout(() => {
          spawnSpark(trailEl, node.x, node.y + 1, 14, 12);
          window.GameAudio.unlock();
        }, 180);
      }
    });

    // 3. Tempatkan karakter di posisi sandar perahu (tidak menutupi papan)
    placeChar(charEl, config, currentPosId);

    // 4. Pada HP yang scroll horizontal, pusatkan pada karakter
    if (viewportEl && viewportEl.scrollWidth > viewportEl.clientWidth) {
      const dock = getDockPos(config, currentPosId);
      const targetScroll = (dock.x / 100) * viewportEl.scrollWidth - viewportEl.clientWidth / 2;
      viewportEl.scrollLeft = Math.max(0, targetScroll);
    }

    if (trailEl) trailEl.innerHTML = "";
    activeAnimations[mapKey] = false;
  }

  function placeChar(charEl, config, nodeId) {
    const pos = getDockPos(config, nodeId);
    charEl.style.left = `${pos.x}%`;
    charEl.style.top = `${pos.y}%`;
    charEl.classList.remove("is-moving", "is-arrived");
  }

  function isMoving(mapKey) {
    return !!activeAnimations[mapKey];
  }

  function moveCharacter({ mapKey, config, charEl, trailEl, viewportEl, fromId, toId, onArrive }) {
    if (activeAnimations[mapKey]) return;
    activeAnimations[mapKey] = true;

    const rawPts = buildPathPoints(config, fromId, toId);
    const measured = measurePolyline(rawPts);

    if (measured.total < 1.2) {
      charEl.classList.add("is-arrived");
      window.GameAudio.arrive();
      setTimeout(() => {
        charEl.classList.remove("is-arrived");
        activeAnimations[mapKey] = false;
        if (onArrive) onArrive();
      }, 480);
      return;
    }

    const durationMs = Math.max(950, Math.min(2500, measured.total * 34));
    const startTime = performance.now();
    let lastSparkTime = 0;
    let lastSplashTime = 0;
    let lastX = measured.pts[0][0];

    charEl.classList.remove("is-arrived");
    charEl.classList.add("is-moving");

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pos = pointAtDistance(measured, eased * measured.total);

      if (Math.abs(pos.x - lastX) > 0.08) {
        if (pos.x < lastX) charEl.classList.add("facing-left");
        else charEl.classList.remove("facing-left");
        lastX = pos.x;
      }

      charEl.style.left = `${pos.x}%`;
      charEl.style.top = `${pos.y}%`;

      if (viewportEl && viewportEl.scrollWidth > viewportEl.clientWidth) {
        const targetScroll = (pos.x / 100) * viewportEl.scrollWidth - viewportEl.clientWidth / 2;
        viewportEl.scrollLeft = Math.max(0, targetScroll);
      }

      if (now - lastSparkTime > 80) {
        spawnSpark(trailEl, pos.x, pos.y + 2, 1, 2.2);
        lastSparkTime = now;
      }
      if (now - lastSplashTime > 360) {
        window.GameAudio.splash();
        lastSplashTime = now;
      }

      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        charEl.classList.remove("is-moving");
        charEl.classList.add("is-arrived");
        spawnSpark(trailEl, pos.x, pos.y, 10, 6);
        window.GameAudio.arrive();
        setTimeout(() => {
          charEl.classList.remove("is-arrived");
          activeAnimations[mapKey] = false;
          if (onArrive) onArrive();
        }, 560);
      }
    }

    requestAnimationFrame(step);
  }

  return { renderMap, moveCharacter, isMoving };
})();
