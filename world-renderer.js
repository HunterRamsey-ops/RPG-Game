(() => {
  const world = document.querySelector(".world");
  const canvas = document.querySelector("#world-render-canvas");
  const context = canvas?.getContext("2d");
  if (!world || !canvas || !context) return;
  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = 96;
  grainCanvas.height = 96;
  const grainContext = grainCanvas.getContext("2d");
  const grainPixels = grainContext.createImageData(grainCanvas.width, grainCanvas.height);
  const grainRandom = seededRandom(47821);
  for (let index = 0; index < grainPixels.data.length; index += 4) {
    const tone = 112 + Math.floor(grainRandom() * 48);
    grainPixels.data[index] = tone;
    grainPixels.data[index + 1] = tone;
    grainPixels.data[index + 2] = tone;
    grainPixels.data[index + 3] = 28;
  }
  grainContext.putImageData(grainPixels, 0, 0);
  const grainPattern = context.createPattern(grainCanvas, "repeat");

  const palettes = {
    plains: {
      sky: ["#344c5a", "#b6b69e"],
      far: "#89978d",
      middle: "#647862",
      ground: ["#536248", "#293b31"],
      accent: "#9b9b67",
      stone: "#687066",
      water: "#627d7b"
    },
    jungle: {
      sky: ["#183e43", "#77927a"],
      far: "#607c70",
      middle: "#395844",
      ground: ["#38533a", "#172b24"],
      accent: "#8d9a51",
      stone: "#5b6250",
      water: "#355f58"
    },
    mountains: {
      sky: ["#344b5a", "#b4b6ad"],
      far: "#a4aaa5",
      middle: "#69746f",
      ground: ["#77786b", "#363d3a"],
      accent: "#c5c6b6",
      stone: "#777b75",
      water: "#5c767a"
    },
    arctic: {
      sky: ["#4c6875", "#c5d3d2"],
      far: "#c4d0cb",
      middle: "#91a5a2",
      ground: ["#b6c8c0", "#647a7b"],
      accent: "#e1e7dd",
      stone: "#829795",
      water: "#557c87"
    },
    desert: {
      sky: ["#7d7569", "#d4b895"],
      far: "#ba9d79",
      middle: "#9f815d",
      ground: ["#bd9b68", "#6e563e"],
      accent: "#dfbf82",
      stone: "#8b755c",
      water: "#64817d"
    },
    wetlands: {
      sky: ["#3c5960", "#9aa79b"],
      far: "#7d9185",
      middle: "#546d5e",
      ground: ["#526b57", "#263c35"],
      accent: "#a1a178",
      stone: "#656d5e",
      water: "#486d68"
    },
    ocean: {
      sky: ["#355a70", "#b5c3b4"],
      far: "#809b98",
      middle: "#537976",
      ground: ["#43777a", "#173e50"],
      accent: "#b2c2aa",
      stone: "#637b77",
      water: "#286275"
    }
  };

  let resizeObserver;

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function currentSeed(biome) {
    const realmId = window.RiftboundWorldAtlas?.getCurrentRealmId?.() || "realm-001";
    return [...`${realmId}:${biome}`].reduce((value, character) =>
      (Math.imul(value, 31) + character.charCodeAt(0)) >>> 0, 2166136261);
  }

  function gradient(top, bottom, height) {
    const fill = context.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, top);
    fill.addColorStop(1, bottom);
    return fill;
  }

  function drawCloud(x, y, width, opacity) {
    context.save();
    context.globalAlpha = opacity;
    const haze = context.createRadialGradient(x, y, width * 0.08, x, y, width);
    haze.addColorStop(0, "rgba(242,236,215,.46)");
    haze.addColorStop(0.52, "rgba(226,228,215,.18)");
    haze.addColorStop(1, "rgba(226,228,215,0)");
    context.fillStyle = haze;
    context.beginPath();
    context.ellipse(x, y, width, width * 0.22, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawRidge(width, height, baseY, amplitude, color, random, sharpness = 0.45) {
    const points = [];
    const steps = 18;
    for (let index = 0; index <= steps; index += 1) {
      const x = width * index / steps;
      const variation = (random() - 0.5) * amplitude;
      const y = baseY + variation - Math.sin(index / steps * Math.PI) * amplitude * 0.22;
      points.push([x, y]);
    }

    context.beginPath();
    context.moveTo(0, height);
    context.lineTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) {
      const [x, y] = points[index];
      if (sharpness > 0.7) {
        context.lineTo(x, y);
      } else {
        const [previousX, previousY] = points[index - 1];
        context.quadraticCurveTo(previousX + (x - previousX) * 0.58, previousY, x, y);
      }
    }
    context.lineTo(width, height);
    context.closePath();
    context.fillStyle = color;
    context.fill();

    if (sharpness > 0.7) {
      context.beginPath();
      points.forEach(([x, y], index) => {
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.strokeStyle = "rgba(230,232,218,.22)";
      context.lineWidth = 1;
      context.stroke();

      context.fillStyle = "rgba(227,232,224,.32)";
      points.forEach(([x, y], index) => {
        const previous = points[index - 1];
        const next = points[index + 1];
        if (!previous || !next || y > baseY - amplitude * 0.48 || y > previous[1] || y > next[1]) return;
        const capWidth = width / steps * (0.5 + random() * 0.5);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x - capWidth * 0.38, y + capWidth * 0.65);
        context.lineTo(x - capWidth * 0.08, y + capWidth * 0.48);
        context.lineTo(x + capWidth * 0.34, y + capWidth * 0.72);
        context.closePath();
        context.fill();
      });
    }
  }

  function drawTree(x, baseY, scale, palette, random, jungle = false) {
    const trunkWidth = scale * (jungle ? 0.11 : 0.09);
    const trunkHeight = scale * (jungle ? 0.82 : 0.65);
    context.fillStyle = "rgba(12,20,16,.22)";
    context.beginPath();
    context.ellipse(x + scale * 0.12, baseY - 1, scale * 0.28, scale * 0.055, 0, 0, Math.PI * 2);
    context.fill();
    const trunk = context.createLinearGradient(x - trunkWidth, 0, x + trunkWidth, 0);
    trunk.addColorStop(0, "rgba(24,30,27,.84)");
    trunk.addColorStop(0.45, palette.stone);
    trunk.addColorStop(1, "rgba(24,30,27,.88)");
    context.fillStyle = trunk;
    context.beginPath();
    context.moveTo(x - trunkWidth * 0.45, baseY);
    context.lineTo(x - trunkWidth, baseY - trunkHeight);
    context.lineTo(x + trunkWidth * 0.62, baseY - trunkHeight * 0.96);
    context.lineTo(x + trunkWidth * 0.5, baseY);
    context.closePath();
    context.fill();

    const canopyY = baseY - trunkHeight;
    const canopyWidth = scale * (jungle ? 0.62 : 0.48);
    const lobes = jungle ? 9 : 7;
    const foliage = context.createRadialGradient(
      x - canopyWidth * 0.18,
      canopyY - canopyWidth * 0.2,
      1,
      x,
      canopyY,
      canopyWidth
    );
    foliage.addColorStop(0, palette.accent);
    foliage.addColorStop(0.4, palette.middle);
    foliage.addColorStop(1, "rgba(22,39,31,.96)");
    context.fillStyle = foliage;
    const canopyPoints = [];
    for (let index = 0; index < 24; index += 1) {
      const angle = Math.PI * 2 * index / 24;
      const radius = 0.68 + random() * 0.32;
      canopyPoints.push([
        x + Math.cos(angle) * canopyWidth * radius,
        canopyY + Math.sin(angle) * canopyWidth * radius * 0.58
      ]);
    }
    context.beginPath();
    const first = canopyPoints[0];
    context.moveTo((first[0] + canopyPoints[1][0]) / 2, (first[1] + canopyPoints[1][1]) / 2);
    for (let index = 1; index <= canopyPoints.length; index += 1) {
      const point = canopyPoints[index % canopyPoints.length];
      const next = canopyPoints[(index + 1) % canopyPoints.length];
      context.quadraticCurveTo(point[0], point[1], (point[0] + next[0]) / 2, (point[1] + next[1]) / 2);
    }
    context.closePath();
    context.fill();
    for (let index = 0; index < lobes; index += 1) {
      const angle = Math.PI * 2 * index / lobes;
      context.fillStyle = index % 2 ? "rgba(24,43,31,.18)" : "rgba(198,190,113,.12)";
      context.beginPath();
      context.ellipse(
        x + Math.cos(angle) * canopyWidth * 0.4,
        canopyY + Math.sin(angle) * canopyWidth * 0.25,
        canopyWidth * (0.2 + random() * 0.08),
        canopyWidth * (0.12 + random() * 0.07),
        angle * 0.16,
        0,
        Math.PI * 2
      );
      context.fill();
    }
    context.globalAlpha = 0.15;
    for (let index = 0; index < 18; index += 1) {
      const px = x + (random() - 0.5) * canopyWidth * 1.6;
      const py = canopyY + (random() - 0.5) * canopyWidth * 0.85;
      context.fillStyle = random() > 0.5 ? "#d7d18c" : "#101c18";
      context.beginPath();
      context.ellipse(px, py, scale * 0.025, scale * 0.016, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawRock(x, y, scale, palette, random) {
    const width = scale * (0.7 + random() * 0.9);
    const height = width * (0.36 + random() * 0.18);
    context.save();
    context.shadowColor = "rgba(12,18,16,.34)";
    context.shadowBlur = scale * 0.17;
    context.shadowOffsetX = scale * 0.1;
    context.shadowOffsetY = scale * 0.12;
    const rockFill = context.createLinearGradient(x, y - height, x + width, y + height);
    rockFill.addColorStop(0, palette.accent);
    rockFill.addColorStop(0.42, palette.stone);
    rockFill.addColorStop(1, "rgba(35,44,40,.95)");
    context.fillStyle = rockFill;
    context.beginPath();
    context.moveTo(x - width * 0.5, y);
    context.lineTo(x - width * 0.33, y - height * 0.55);
    context.lineTo(x + width * 0.12, y - height);
    context.lineTo(x + width * 0.42, y - height * 0.62);
    context.lineTo(x + width * 0.5, y);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawRuin(x, baseY, scale, palette) {
    const blockWidth = scale * 0.16;
    const blockHeight = scale * 0.13;
    const stone = context.createLinearGradient(x, 0, x + blockWidth, 0);
    stone.addColorStop(0, "rgba(34,43,39,.94)");
    stone.addColorStop(0.38, palette.stone);
    stone.addColorStop(1, "rgba(40,47,43,.9)");
    context.fillStyle = stone;
    context.strokeStyle = "rgba(27,35,32,.58)";
    context.lineWidth = Math.max(1, scale * 0.018);
    for (let row = 0; row < 5; row += 1) {
      const gap = row === 0 || row === 4 ? scale * 0.22 : 0;
      const y = baseY - (row + 1) * blockHeight;
      context.fillRect(x, y, blockWidth, blockHeight * 0.92);
      context.strokeRect(x, y, blockWidth, blockHeight * 0.92);
      context.fillRect(x + blockWidth * 2.1 + gap, y, blockWidth, blockHeight * 0.92);
      context.strokeRect(x + blockWidth * 2.1 + gap, y, blockWidth, blockHeight * 0.92);
      if (row === 4) {
        context.fillRect(x - blockWidth * 0.16, y, blockWidth * 3.6 + gap, blockHeight * 0.72);
        context.strokeRect(x - blockWidth * 0.16, y, blockWidth * 3.6 + gap, blockHeight * 0.72);
      }
    }
    context.globalAlpha = 0.28;
    context.strokeStyle = "#1a2420";
    context.beginPath();
    context.moveTo(x + blockWidth * 0.66, baseY - blockHeight * 2.1);
    context.lineTo(x + blockWidth * 0.53, baseY - blockHeight * 2.6);
    context.lineTo(x + blockWidth * 0.78, baseY - blockHeight * 3.1);
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawGround(width, height, horizon, palette, random, biome, underwater) {
    const ground = context.createLinearGradient(0, horizon, 0, height);
    ground.addColorStop(0, palette.ground[0]);
    ground.addColorStop(0.34, palette.middle);
    ground.addColorStop(1, palette.ground[1]);
    context.fillStyle = ground;
    context.fillRect(0, horizon, width, height - horizon);

    if (biome === "ocean" && !underwater) {
      context.fillStyle = palette.water;
      context.fillRect(0, horizon, width, height - horizon);
      for (let row = 0; row < 35; row += 1) {
        const y = horizon + random() * (height - horizon);
        const x = random() * width;
        const length = width * (0.012 + random() * 0.09) * (y / height);
        context.globalAlpha = 0.08 + random() * 0.14;
        context.strokeStyle = random() > 0.45 ? "#d5d9c1" : "#112c3b";
        context.lineWidth = 1 + random() * 1.8;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + length * 0.5, y - 2, x + length, y);
        context.stroke();
      }
      context.globalAlpha = 1;
      return;
    }

    if (underwater) {
      const seabed = context.createLinearGradient(0, horizon, 0, height);
      seabed.addColorStop(0, "#36747a");
      seabed.addColorStop(0.55, "#1c515c");
      seabed.addColorStop(1, "#103644");
      context.fillStyle = seabed;
      context.fillRect(0, horizon, width, height - horizon);
      for (let index = 0; index < 8; index += 1) {
        const x = random() * width;
        const baseY = horizon + (0.58 + random() * 0.4) * (height - horizon);
        context.strokeStyle = `rgba(116,190,166,${0.18 + random() * 0.2})`;
        context.lineWidth = 1.5 + random() * 2;
        context.beginPath();
        context.moveTo(x, baseY);
        context.bezierCurveTo(x - 15, baseY - 35, x + 17, baseY - 52, x + 4, baseY - 78);
        context.stroke();
      }
      for (let index = 0; index < 50; index += 1) {
        const x = random() * width;
        const y = horizon + random() * (height - horizon);
        context.fillStyle = `rgba(205,235,219,${0.08 + random() * 0.16})`;
        context.beginPath();
        context.arc(x, y, 0.6 + random() * 1.5, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }

    if (biome === "desert") {
      context.globalAlpha = 0.3;
      for (let dune = 0; dune < 4; dune += 1) {
        const y = horizon + (0.16 + dune * 0.17) * (height - horizon);
        context.beginPath();
        context.moveTo(0, y + 22);
        context.bezierCurveTo(width * 0.26, y - 34, width * 0.64, y + 44, width, y - 14);
        context.lineTo(width, height);
        context.lineTo(0, height);
        context.closePath();
        context.fillStyle = dune % 2 ? "#d1ad76" : "#876d4e";
        context.fill();
      }
      context.globalAlpha = 1;
    } else if (biome === "wetlands") {
      for (let pool = 0; pool < 5; pool += 1) {
        const x = random() * width;
        const y = horizon + (0.42 + random() * 0.5) * (height - horizon);
        context.fillStyle = "rgba(42,91,88,.42)";
        context.beginPath();
        context.ellipse(x, y, width * (0.035 + random() * 0.05), height * 0.018, 0, 0, Math.PI * 2);
        context.fill();
      }
    }

    if (biome !== "mountains" && biome !== "arctic") {
      context.save();
      context.shadowColor = "rgba(20,25,20,.24)";
      context.shadowBlur = 12;
      context.shadowOffsetY = 4;
      context.beginPath();
      context.moveTo(width * 0.48, horizon + 4);
      context.bezierCurveTo(width * 0.47, height * 0.7, width * 0.25, height * 0.86, width * 0.18, height);
      context.lineTo(width * 0.81, height);
      context.bezierCurveTo(width * 0.69, height * 0.84, width * 0.54, height * 0.66, width * 0.53, horizon + 4);
      context.closePath();
      const road = context.createLinearGradient(width * 0.3, horizon, width * 0.7, height);
      road.addColorStop(0, "rgba(178,157,117,.12)");
      road.addColorStop(0.48, "rgba(149,126,91,.58)");
      road.addColorStop(1, "rgba(125,103,77,.82)");
      context.fillStyle = road;
      context.fill();
      context.restore();
    }

    const detailCount = Math.floor(width * height / 2700);
    for (let index = 0; index < detailCount; index += 1) {
      const x = random() * width;
      const y = horizon + random() * (height - horizon);
      const depth = (y - horizon) / (height - horizon);
      const size = 0.45 + depth * (1.3 + random() * 1.5);
      context.globalAlpha = 0.035 + depth * 0.1;
      context.fillStyle = random() > 0.52 ? palette.accent : "#101d18";
      context.beginPath();
      context.ellipse(x, y, size * 1.4, size * 0.55, random() * 0.4, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    const treeCount = biome === "jungle" ? 16 : biome === "plains" ? 10 : biome === "wetlands" ? 8 : 4;
    for (let index = 0; index < treeCount; index += 1) {
      const depth = 0.12 + random() * 0.68;
      const scale = height * (0.045 + depth * (biome === "jungle" ? 0.18 : 0.13));
      const x = random() * width;
      const y = horizon + depth * (height - horizon) * 0.62;
      drawTree(x, y, scale, palette, random, biome === "jungle");
    }

    if (biome === "wetlands") {
      for (let index = 0; index < 70; index += 1) {
        const x = random() * width;
        const y = horizon + (0.35 + random() * 0.62) * (height - horizon);
        const length = height * (0.015 + random() * 0.045);
        context.strokeStyle = `rgba(168,167,111,${0.2 + random() * 0.22})`;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + (random() - 0.5) * 7, y - length);
        context.stroke();
      }
    }

    if (biome !== "ocean") {
      const blades = Math.floor(width * (biome === "jungle" ? 0.13 : 0.09));
      for (let index = 0; index < blades; index += 1) {
        const depth = 0.32 + random() * 0.68;
        const x = random() * width;
        const y = horizon + depth * (height - horizon);
        const length = height * (0.004 + depth * (biome === "wetlands" ? 0.04 : 0.027));
        context.globalAlpha = 0.22 + depth * 0.32;
        context.strokeStyle = random() > 0.54 ? palette.accent : palette.ground[1];
        context.lineWidth = 0.5 + depth * 1.1;
        context.beginPath();
        context.moveTo(x, y);
        context.quadraticCurveTo(x + (random() - 0.5) * length, y - length * 0.52, x + (random() - 0.5) * length * 0.8, y - length);
        context.stroke();
      }
      context.globalAlpha = 1;
    }

    for (let index = 0; index < 26; index += 1) {
      const depth = 0.35 + random() * 0.65;
      drawRock(random() * width, horizon + depth * (height - horizon), height * (0.018 + depth * 0.035), palette, random);
    }
    drawRuin(width * 0.12, horizon + (height - horizon) * 0.56, height * 0.22, palette);
    drawRuin(width * 0.76, horizon + (height - horizon) * 0.64, height * 0.17, palette);
  }

  function render() {
    const bounds = world.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const width = bounds.width;
    const height = bounds.height;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const biome = world.dataset.underwater === "true"
      ? "ocean"
      : palettes[world.dataset.biome] ? world.dataset.biome : "plains";
    const palette = palettes[biome];
    const underwater = world.dataset.underwater === "true";
    const random = seededRandom(currentSeed(`${biome}:${underwater}`));
    const horizon = height * (biome === "mountains" ? 0.53 : biome === "ocean" ? 0.49 : 0.57);
    const light = world.dataset.light || "day";
    const skyTop = light === "night" ? "#101b2c" : light === "dusk" ? "#7a665a" : palette.sky[0];
    const skyHorizon = light === "night" ? "#41515b" : light === "dusk" ? "#c09371" : palette.sky[1];

    context.clearRect(0, 0, width, height);
    context.fillStyle = gradient(skyTop, skyHorizon, height * 0.64);
    context.fillRect(0, 0, width, height);

    if (underwater) {
      for (let ray = 0; ray < 7; ray += 1) {
        const x = width * (0.12 + random() * 0.8);
        const rayFill = context.createLinearGradient(x, 0, x + width * 0.14, horizon);
        rayFill.addColorStop(0, "rgba(178,226,217,.16)");
        rayFill.addColorStop(1, "rgba(178,226,217,0)");
        context.fillStyle = rayFill;
        context.beginPath();
        context.moveTo(x - width * 0.025, 0);
        context.lineTo(x + width * 0.025, 0);
        context.lineTo(x + width * 0.18, horizon);
        context.lineTo(x - width * 0.16, horizon);
        context.closePath();
        context.fill();
      }
    } else {
      for (let index = 0; index < 7; index += 1) {
        drawCloud(random() * width, height * (0.12 + random() * 0.27), width * (0.08 + random() * 0.16), 0.16 + random() * 0.22);
      }
    }

    if (light !== "night" && !underwater) {
      const sunX = width * (0.72 + random() * 0.12);
      const sunY = height * (light === "dusk" ? 0.37 : 0.24);
      const glow = context.createRadialGradient(sunX, sunY, 2, sunX, sunY, height * 0.21);
      glow.addColorStop(0, "rgba(255,230,179,.34)");
      glow.addColorStop(0.22, "rgba(255,226,176,.11)");
      glow.addColorStop(1, "rgba(255,226,176,0)");
      context.fillStyle = glow;
      context.fillRect(sunX - height * 0.22, sunY - height * 0.22, height * 0.44, height * 0.44);
    }

    if (biome === "mountains" || biome === "arctic") {
      drawRidge(width, height, horizon + height * 0.07, height * 0.34, palette.far, random, 0.95);
      drawRidge(width, height, horizon + height * 0.16, height * 0.28, palette.middle, random, 0.9);
    } else {
      drawRidge(width, height, horizon - height * 0.04, height * 0.16, palette.far, random, 0.34);
      drawRidge(width, height, horizon + height * 0.12, height * 0.14, palette.middle, random, 0.3);
    }
    drawGround(width, height, horizon, palette, random, biome, underwater);

    const atmosphericHaze = context.createLinearGradient(0, horizon - height * 0.1, 0, horizon + height * 0.16);
    atmosphericHaze.addColorStop(0, "rgba(223,225,209,0)");
    atmosphericHaze.addColorStop(0.54, light === "night" ? "rgba(105,128,139,.14)" : "rgba(226,225,205,.27)");
    atmosphericHaze.addColorStop(1, "rgba(223,225,209,0)");
    context.fillStyle = atmosphericHaze;
    context.fillRect(0, horizon - height * 0.1, width, height * 0.28);

    if (light === "night") {
      const moonX = width * 0.78;
      const moonY = height * 0.2;
      context.fillStyle = "rgba(222,232,226,.74)";
      context.beginPath();
      context.arc(moonX, moonY, Math.max(5, height * 0.012), 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(16,27,44,.95)";
      context.beginPath();
      context.arc(moonX + height * 0.006, moonY - height * 0.006, Math.max(5, height * 0.011), 0, Math.PI * 2);
      context.fill();
      for (let star = 0; star < 42; star += 1) {
        context.fillStyle = `rgba(233,238,226,${0.25 + random() * 0.55})`;
        context.fillRect(random() * width, random() * height * 0.42, 1, 1);
      }
    }

    if (world.dataset.weather === "volcanic-eruption") {
      const emberGlow = context.createRadialGradient(width * 0.62, height * 0.58, 2, width * 0.62, height * 0.58, width * 0.35);
      emberGlow.addColorStop(0, "rgba(236,105,47,.3)");
      emberGlow.addColorStop(1, "rgba(236,105,47,0)");
      context.fillStyle = emberGlow;
      context.fillRect(0, 0, width, height);
    }

    const vignette = context.createRadialGradient(width * 0.5, height * 0.48, height * 0.18, width * 0.5, height * 0.48, width * 0.76);
    vignette.addColorStop(0, "rgba(10,16,16,0)");
    vignette.addColorStop(1, "rgba(10,16,16,.34)");
    context.fillStyle = vignette;
    context.fillRect(0, 0, width, height);
    if (grainPattern) {
      context.globalAlpha = 0.12;
      context.fillStyle = grainPattern;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
    }
  }

  if ("ResizeObserver" in window) {
    resizeObserver = new ResizeObserver(render);
    resizeObserver.observe(world);
  } else {
    window.addEventListener("resize", render);
  }

  window.addEventListener("riftbound:realm-changed", render);
  window.addEventListener("riftbound:weather-changed", render);
  render();
})();
