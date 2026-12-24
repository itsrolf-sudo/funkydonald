// Absolute tiles 14–15 of the existing painted detail atlas. Fetch and
// decode in parallel with the terrain, then upload the finished atlas once.
const works = ["lansdowne", "lincoln", "jefferson", "adams"];
let portraits = [];
export async function prepareCollection() {
  if (typeof Image === "undefined") return;
  portraits = await Promise.all(
    works.map(async (name) => {
      const image = new Image();
      image.decoding = "async";
      image.src = "assets/" + name + ".jpg";
      try {
        await image.decode();
        return image;
      } catch {
        return null;
      }
    }),
  );
}

export function hangArt(texture, c) {
  if (!c.save || !c.drawImage) return;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingQuality = "high";
  portraits.forEach((image, i) => {
    const x = 512 + i * 128;
    c.fillStyle = "#271b16";
    c.fillRect(x, 768, 128, 256);
    image ||= portraits.find(Boolean);
    if (!image) return;
    // Panel UVs are inset four pixels. The non-square frames restore the
    // original proportions of the oil paintings.
    c.drawImage(image, x + 2, 770, 124, 252);
    c.strokeStyle = "#bd8849";
    c.lineWidth = 1.4;
    c.strokeRect(x + 5, 773, 118, 246);
  });
  portraits = [];
  // Embroidered rope, acanthus and sunburst surrounding the game crest.
  c.setTransform(1, 0, 0, 1, 384, 128);
  for (let j = 0; j < 84; j++) {
    c.rotate(Math.PI / 42);
    c.fillStyle = j % 2 ? "#af895446" : "#efd18b40";
    c.beginPath();
    c.moveTo(-1.65, 96);
    c.lineTo(0, 61);
    c.lineTo(1.65, 96);
    c.fill();
    c.fillStyle = "#f9d387";
    c.beginPath();
    c.ellipse(0, 116, 1.5, 4.9, 0.91, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#885225";
    c.beginPath();
    c.ellipse(2, 116, 1, 4.3, 0.91, 0, Math.PI * 2);
    c.fill();
    if (j % 2 === 0) {
      c.fillStyle = "#ddab57";
      for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(side * 1.9, 87, 1.1, 4.4, side * 0.55, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  c.restore();
  texture.needsUpdate = true;
}
