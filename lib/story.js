// ─────────────────────────────────────────────────────────────
//  Farm-story generator (Bangla).
//  Composes a natural "farm story" from the structured trip data.
//  If an AI endpoint is configured it can be swapped in; by default
//  this runs a local, deterministic composer so it always works.
// ─────────────────────────────────────────────────────────────

import { getCrop, getLocation, getVehicle } from "./data";

function pick(arr, seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}

export function generateStory({ cropId, originId, destId, vehicleId, farmerName, harvestDate, qtyKg, note }) {
  const crop = getCrop(cropId);
  const origin = getLocation(originId);
  const dest = getLocation(destId);
  const veh = getVehicle(vehicleId);
  const seed = `${cropId}${originId}${harvestDate}${farmerName || ""}`;

  const openers = [
    `${origin?.name || "গ্রাম"}-এর উর্বর মাটিতে যত্নে ফলানো`,
    `${origin?.name || "গ্রাম"}-এর সবুজ খেতে রোদ-বৃষ্টি পেরিয়ে ফলানো`,
    `${origin?.district || ""} অঞ্চলের ${origin?.name || "গ্রাম"}-এ কৃষকের পরিশ্রমে ফলানো`,
  ];
  const middles = [
    `এই ${crop?.name || "ফসল"} সরাসরি কৃষক ${farmerName || ""}-এর হাত থেকে আপনার কাছে পৌঁছেছে।`,
    `এই টাটকা ${crop?.name || "ফসল"} কোনো অতিরিক্ত হাত না ঘুরে আপনার কাছে এসেছে।`,
    `${farmerName || "কৃষক"}-এর খেত থেকে তোলা এই ${crop?.name || "ফসল"} আপনার টেবিল পর্যন্ত এসেছে স্বচ্ছভাবে।`,
  ];
  const closers = [
    `প্রতিটি ধাপ ফসলসেতুতে যাচাইযোগ্য — উৎস থেকে বাজার পর্যন্ত।`,
    `ন্যায্য দাম আর স্বচ্ছ যাত্রা — এটাই ফসলসেতুর প্রতিশ্রুতি।`,
    `কৃষক ন্যায্য দাম পেয়েছেন, আপনি পেয়েছেন বিশ্বাসযোগ্য টাটকা পণ্য।`,
  ];

  const journey = `${harvestDate} তারিখে তোলা হয়, এরপর ${veh?.name || "যানবাহনে"} করে ${origin?.name || "গ্রাম"} থেকে ${dest?.name || "শহরে"} পৌঁছায়।`;
  const noteLine = note ? ` কৃষকের ভাষায়: “${note}”।` : "";

  return `${pick(openers, seed)} ${qtyKg ? qtyKg + " কেজি " : ""}${crop?.name || "ফসল"}। ${pick(middles, seed + "m")} ${journey}${noteLine} ${pick(closers, seed + "c")}`;
}
