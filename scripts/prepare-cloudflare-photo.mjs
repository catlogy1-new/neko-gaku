import { stat, rename, rm } from "node:fs/promises";
import sharp from "sharp";

const file = process.env.TEST_ASSET || "dist/client/IMG_7372.JPG";
const limit = 25 * 1024 * 1024;
const target = 24 * 1024 * 1024;
const tmp = file + ".optimized.jpg";

// The legacy optional photo may have been deleted through TinaCMS.
// Skip only its absence; do not conceal errors for explicitly tested assets.
const original = await stat(file).then((entry) => entry.size).catch((error) => {
  if (error.code === "ENOENT" && !process.env.TEST_ASSET) {
    console.log(`SKIP: deleted optional photo ${file}`);
    process.exit(0);
  }
  throw error;
});

if (original > limit) {
  let success = false;

  try {
    for (const quality of [98, 96, 94, 92, 90, 86, 82, 78]) {
      await rm(tmp, { force: true });

      await sharp(file)
        .rotate()
        .keepIccProfile()
        .jpeg({ quality, mozjpeg: true })
        .toFile(tmp);

      const size = (await stat(tmp)).size;

      if (size <= target) {
        await rename(tmp, file);
        console.log(
          `Optimized: ${(original / 1048576).toFixed(2)} MiB` +
          ` -> ${(size / 1048576).toFixed(2)} MiB`
        );
        success = true;
        break;
      }
    }
  } finally {
    await rm(tmp, { force: true });
  }

  if (!success) {
    throw new Error("Photo compression did not reach Cloudflare limit");
  }
} else {
  console.log("Photo already within Cloudflare limit");
}
