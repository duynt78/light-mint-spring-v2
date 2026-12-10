export const STYLES = [
  { id: "geometric", label: "Hình học" },
  { id: "floral", label: "Hoa" },
  { id: "abstract", label: "Trừu tượng" },
  { id: "tropical", label: "Nhiệt đới" },
  { id: "watercolor", label: "Màu nước" },
  { id: "minimalist", label: "Tối giản" },
  { id: "retro", label: "Retro" },
  { id: "japanese", label: "Nhật" },
  { id: "botanical", label: "Thực vật" },
  { id: "animal", label: "Động vật" },
  { id: "food", label: "Đồ ăn" },
  { id: "celestial", label: "Trời sao" },
] as const;

export const SCHEMES = [
  { id: "vibrant", label: "Rực", hex: ["#FF6B6B", "#FFA07A", "#FFD93D", "#6BCB77", "#4D96FF"] },
  { id: "pastel", label: "Pastel", hex: ["#FFB6C1", "#FF69B4", "#DDA0DD", "#87CEEB", "#FFFACD"] },
  { id: "monochrome", label: "Một màu", hex: ["#1A1A1A", "#4A4A4A", "#8A8A8A", "#C8C8C8", "#F4F4F4"] },
  { id: "earth", label: "Đất", hex: ["#D2B48C", "#C19A6B", "#A0522D", "#8B4513", "#E8D5B7"] },
  { id: "neon", label: "Neon", hex: ["#000000", "#39FF14", "#FF073A", "#FF6EC7", "#00FFFF"] },
  { id: "muted", label: "Dịu", hex: ["#F5F0E8", "#D4CEB8", "#A8B89C", "#7A9B6D", "#4A6B3D"] },
  { id: "jewel", label: "Đá quý", hex: ["#0D2818", "#1E4D2B", "#2E8B57", "#3CB371", "#C5B358"] },
  { id: "neutral", label: "Trung tính", hex: ["#F0EAD6", "#C4B9A0", "#87CEEB", "#4682B4", "#2F4F4F"] },
] as const;

export const DENSITIES = [
  { id: "sparse", label: "Thưa" },
  { id: "medium", label: "Vừa" },
  { id: "dense", label: "Dày" },
] as const;

export const SCALES = [
  { id: "small", label: "Nhỏ" },
  { id: "medium", label: "Vừa" },
  { id: "large", label: "Lớn" },
] as const;

export const PRODUCTS = [
  { id: "apparel", label: "Áo" },
  { id: "home-decor", label: "Nhà" },
  { id: "stationery", label: "Giấy" },
  { id: "phone-cases", label: "Ốp" },
  { id: "fabric", label: "Vải" },
  { id: "wallpaper", label: "Tường" },
  { id: "gift-wrap", label: "Gói quà" },
  { id: "accessories", label: "Phụ kiện" },
] as const;

export const MOODS = [
  { id: "calm", label: "Êm" },
  { id: "energetic", label: "Nhanh" },
  { id: "luxurious", label: "Sang" },
  { id: "playful", label: "Vui" },
  { id: "romantic", label: "Lãng mạn" },
  { id: "edgy", label: "Sắc" },
  { id: "natural", label: "Tự nhiên" },
  { id: "festive", label: "Lễ" },
  { id: "professional", label: "Việc" },
  { id: "whimsical", label: "Mộng" },
] as const;

export type StyleId = (typeof STYLES)[number]["id"];
export type SchemeId = (typeof SCHEMES)[number]["id"];
export type DensityId = (typeof DENSITIES)[number]["id"];
export type ScaleId = (typeof SCALES)[number]["id"];
export type ProductId = (typeof PRODUCTS)[number]["id"];
export type MoodId = (typeof MOODS)[number]["id"];

export type Palette = { name: string; hex: string[]; desc: string; bestFor: string };

type Ideas = { trending: string[]; classic: string[]; tips: string[] };

export const IDEAS: Record<ProductId, Ideas> = {
  apparel: {
    trending: [
      "mushroom cottagecore with ferns and snails, earthy watercolor",
      "Y2K chrome hearts and butterflies, holographic silver on pink",
      "dark academia books, quills, and botanical sketches on cream",
      "maximalist tropical parrots and monstera leaves, bold colors",
    ],
    classic: [
      "classic polka dots in navy and white, clean geometric",
      "French toile countryside scene, blue on white",
      "Hawaiian hibiscus and palm fronds, vintage style",
      "liberty-style ditsy flowers in pastel on white",
    ],
    tips: ["Vải in cần nhìn ổn từ xa.", "Mật độ vừa bán chạy hơn hoa văn quá thưa hoặc quá đặc."],
  },
  "home-decor": {
    trending: [
      "Japanese wabi-sabi brush strokes, navy on linen",
      "terrazzo fragments in blush, sage, and terracotta",
      "mid-century shapes in mustard and teal",
      "coastal shells and coral, soft blue watercolor",
    ],
    classic: [
      "William Morris floral vines",
      "damask scrollwork in silver on charcoal",
      "Moroccan tile geometric in blue and white",
      "chinoiserie birds and cherry blossoms on cream",
    ],
    tips: ["Rèm và ga giường hợp ô lặp lớn.", "Nền trung tính dễ bán hơn."],
  },
  stationery: {
    trending: [
      "moons, crystals, moths, and herbs on black",
      "minimalist line art, single color",
      "retro 70s flowers in orange, brown, and yellow",
      "zodiac constellations, gold on navy",
    ],
    classic: [
      "watercolor roses and peonies",
      "geometric grid, clean modern",
      "herb illustrations, vintage style",
      "confetti dots on white",
    ],
    tips: ["Hoa văn sổ tay nên nhỏ, còn chỗ để viết."],
  },
  "phone-cases": {
    trending: [
      "abstract gradient waves, iridescent",
      "pressed flowers on a light ground",
      "pixel sprites, 8-bit",
      "marble and gold veins",
    ],
    classic: [
      "palm leaves on black",
      "galaxy nebula with stars",
      "metallic hexagons",
      "cherry blossom on pastel pink",
    ],
    tips: ["Ốp nhỏ, cần tương phản mạnh."],
  },
  fabric: {
    trending: [
      "block-print florals, indigo stamp",
      "wax-print geometry, bold primaries",
      "Scandinavian folk birds and flowers",
      "shibori indigo and white",
    ],
    classic: [
      "gingham check",
      "paisley in jewel tones",
      "ticking stripes, blue and cream",
      "calico small flowers",
    ],
    tips: ["Half-drop đỡ nhàm hơn ô lặp thẳng."],
  },
  wallpaper: {
    trending: [
      "oversized banana leaves",
      "hand-painted brushstrokes, earth tones",
      "art deco fans, gold and emerald",
      "pampas grass and wildflowers, neutral",
    ],
    classic: [
      "toile pastoral, blue on white",
      "vertical stripe with texture",
      "ogee trellis",
      "climbing vine with birds",
    ],
    tips: ["Sọc dọc dễ canh khi dán."],
  },
  "gift-wrap": {
    trending: [
      "mushrooms, berries, and acorns, storybook",
      "paint splashes, party colors",
      "animals with party hats",
      "geometric shapes, foil effect",
    ],
    classic: [
      "holly, pine, and red berries",
      "confetti on cream",
      "vintage roses with bows",
      "candy stripes",
    ],
    tips: ["Giấy gói phải đẹp cả khi bị nhàu."],
  },
  accessories: {
    trending: [
      "micro monogram repeat",
      "bandana paisley, unexpected colors",
      "chain and tassel border",
      "tie-dye swirl",
    ],
    classic: [
      "polka dots at two scales",
      "anchors and ropes on navy",
      "leopard spots",
      "houndstooth",
    ],
    tips: ["Khăn và túi cần cùng một hoa văn ở nhiều cỡ."],
  },
};

export const PALETTES: Record<MoodId, Palette[]> = {
  calm: [
    { name: "Ocean Breeze", hex: ["#E8F4F8", "#B8D4E3", "#7EB5D6", "#4A90B8", "#2C6E91"], desc: "Xanh bọt biển đến xanh đậm", bestFor: "Ga, giấy dán tường" },
    { name: "Sage Garden", hex: ["#F5F0E8", "#D4CEB8", "#A8B89C", "#7A9B6D", "#4A6B3D"], desc: "Xanh xám và nền ấm", bestFor: "Vải nhà, đồ hữu cơ" },
    { name: "Lavender Fields", hex: ["#F3EEF8", "#D9CCE5", "#B89FCC", "#9B7BB5", "#7D5A9E"], desc: "Tím nhạt", bestFor: "Giấy, đồ thư giãn" },
  ],
  energetic: [
    { name: "Electric Pop", hex: ["#FF6B6B", "#FFA07A", "#FFD93D", "#6BCB77", "#4D96FF"], desc: "Màu đậm, rõ", bestFor: "Đồ thể thao, đồ trẻ em" },
    { name: "Sunset Rave", hex: ["#FF006E", "#FB5607", "#FFBE0B", "#8338EC", "#3A86FF"], desc: "Bão hòa cao", bestFor: "Ốp, phụ kiện" },
    { name: "Citrus Burst", hex: ["#FF4500", "#FF8C00", "#FFD700", "#9ACD32", "#00CED1"], desc: "Từ nóng sang lạnh", bestFor: "Hè, bao bì" },
  ],
  luxurious: [
    { name: "Black Gold", hex: ["#1A1A1A", "#2C2C2C", "#B8860B", "#DAA520", "#FFD700"], desc: "Đen và vàng", bestFor: "Bao bì cao cấp" },
    { name: "Emerald Palace", hex: ["#0D2818", "#1E4D2B", "#2E8B57", "#3CB371", "#C5B358"], desc: "Lục và vàng cũ", bestFor: "Khăn, giấy dán" },
    { name: "Midnight Sapphire", hex: ["#0C1445", "#1B2A6B", "#2E4DA7", "#C0C0C0", "#E8D5B7"], desc: "Navy, bạc, champagne", bestFor: "Đồ tối, giấy mời" },
  ],
  playful: [
    { name: "Candy Shop", hex: ["#FF69B4", "#FF1493", "#BA55D3", "#00CED1", "#98FB98"], desc: "Kẹo", bestFor: "Đồ trẻ em, tiệc" },
    { name: "Bubble Gum", hex: ["#FFB6C1", "#FF69B4", "#DDA0DD", "#87CEEB", "#FFFACD"], desc: "Hồng và pastel", bestFor: "Kawaii" },
    { name: "Retro Arcade", hex: ["#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#FF00FF"], desc: "Màu nguyên", bestFor: "Đồ game" },
  ],
  romantic: [
    { name: "Rose Garden", hex: ["#FFF0F5", "#FFB6C1", "#FF69B4", "#DB7093", "#8B2252"], desc: "Hồng nhạt đến đậm", bestFor: "Cưới, valentine" },
    { name: "French Provence", hex: ["#F5F0E8", "#E8D5C4", "#D4A0A0", "#8E6B8E", "#4A3B5E"], desc: "Hồng bụi, tím khói", bestFor: "Nhà, sổ" },
    { name: "Golden Hour", hex: ["#FFF8E7", "#FFE4B5", "#F4A460", "#CD853F", "#8B4513"], desc: "Vàng chiều", bestFor: "Boho, thu" },
  ],
  edgy: [
    { name: "Concrete Jungle", hex: ["#1A1A2E", "#16213E", "#0F3460", "#E94560", "#533483"], desc: "Tối, một điểm neon", bestFor: "Streetwear" },
    { name: "Acid Wash", hex: ["#000000", "#39FF14", "#FF073A", "#FF6EC7", "#00FFFF"], desc: "Đen và neon", bestFor: "Đồ tối" },
    { name: "Grunge", hex: ["#2C2C2C", "#4A4A4A", "#8B0000", "#CD853F", "#DEB887"], desc: "Rỉ và than", bestFor: "Vintage" },
  ],
  natural: [
    { name: "Forest Floor", hex: ["#2D5016", "#5C7A29", "#8BA446", "#C5B358", "#8B6914"], desc: "Rêu, vỏ cây", bestFor: "Đồ ngoài trời" },
    { name: "Desert Stone", hex: ["#D2B48C", "#C19A6B", "#A0522D", "#8B4513", "#E8D5B7"], desc: "Cát, đất nung", bestFor: "Gốm, mỹ phẩm" },
    { name: "Coastal Drift", hex: ["#F0EAD6", "#C4B9A0", "#87CEEB", "#4682B4", "#2F4F4F"], desc: "Cát và biển", bestFor: "Đồ biển" },
  ],
  festive: [
    { name: "Holiday Classic", hex: ["#8B0000", "#006400", "#FFD700", "#FFFAF0", "#8B4513"], desc: "Đỏ, lục, vàng", bestFor: "Giáng sinh" },
    { name: "Celebration", hex: ["#FFD700", "#FF6347", "#FF1493", "#7B68EE", "#00CED1"], desc: "Hội", bestFor: "Sinh nhật" },
    { name: "Harvest Moon", hex: ["#FF8C00", "#8B4513", "#CD853F", "#8B0000", "#556B2F"], desc: "Lá thu", bestFor: "Mùa thu" },
  ],
  professional: [
    { name: "Corporate Navy", hex: ["#1B2838", "#2C3E50", "#34495E", "#95A5A6", "#ECF0F1"], desc: "Navy và xám", bestFor: "Văn phòng" },
    { name: "Slate & Steel", hex: ["#2F4F4F", "#708090", "#A9A9A9", "#C0C0C0", "#F5F5F5"], desc: "Xám lạnh", bestFor: "Đồ công nghệ" },
    { name: "Executive Burgundy", hex: ["#4A0E0E", "#722F37", "#8B4513", "#D4A76A", "#F5F0E8"], desc: "Rượu vang và kem", bestFor: "Sổ cao cấp" },
  ],
  whimsical: [
    { name: "Fairy Garden", hex: ["#E6E6FA", "#DDA0DD", "#98FB98", "#FFD700", "#87CEEB"], desc: "Pastel phép", bestFor: "Phòng trẻ em" },
    { name: "Sunset Unicorn", hex: ["#FF6B6B", "#FF9A9E", "#FAD390", "#C8D6E5", "#8E44AD"], desc: "Tím và đào", bestFor: "Quà lạ" },
    { name: "Enchanted Forest", hex: ["#2E4600", "#486B00", "#A2C523", "#7B2D8E", "#F4D03F"], desc: "Lục, tím, vàng", bestFor: "Bìa sách" },
  ],
};

const STYLE_WORDS: [StyleId, string[]][] = [
  ["geometric", ["geometric", "hình học", "lưới", "kim cương", "triangle", "hexagon", "stripe", "sọc", "caro"]],
  ["floral", ["floral", "flower", "hoa", "rose", "peony", "blossom"]],
  ["abstract", ["abstract", "trừu tượng", "blob", "splash"]],
  ["tropical", ["tropical", "nhiệt đới", "palm", "monstera", "hibiscus", "lá chuối"]],
  ["watercolor", ["watercolor", "màu nước", "wash"]],
  ["minimalist", ["minimal", "tối giản", "line art"]],
  ["retro", ["retro", "70s", "vintage", "sunburst", "y2k"]],
  ["japanese", ["japanese", "nhật", "wabi", "seigaiha", "sóng", "sakura", "cherry"]],
  ["botanical", ["botanical", "leaf", "lá", "fern", "herb", "vine"]],
  ["animal", ["animal", "leopard", "spot", "scale", "da báo", "vảy"]],
  ["food", ["food", "citrus", "berry", "fruit", "quả", "cam"]],
  ["celestial", ["celestial", "star", "moon", "sao", "trăng", "zodiac", "galaxy"]],
];

export function guessStyle(prompt: string): StyleId {
  const text = prompt.toLowerCase();
  for (const [id, words] of STYLE_WORDS) {
    if (words.some((word) => text.includes(word))) return id;
  }
  return "floral";
}

export function schemeHex(id: SchemeId): string[] {
  const row = SCHEMES.find((item) => item.id === id) ?? SCHEMES[0];
  return [...row.hex];
}

export const MCP_CONFIG = `{
  "mcpServers": {
    "patternforge-create": {
      "command": "npx",
      "args": ["-y", "patternforge-create-mcp"]
    }
  }
}`;

export const DIFFUSION_PY = `import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.nn.modules.utils import _pair
from diffusers import StableDiffusionPipeline, DDPMScheduler

def pick_device():
    if torch.cuda.is_available():
        return "cuda", torch.float16
    if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        return "mps", torch.float32
    return "cpu", torch.float32

def circular_forward(self, x, weight, bias):
    pad = self._reversed_padding_repeated_twice
    working = F.pad(x, (pad[0], pad[1], 0, 0), mode="circular")
    working = F.pad(working, (0, 0, pad[2], pad[3]), mode="circular")
    return F.conv2d(working, weight, bias, self.stride, _pair(0), self.dilation, self.groups)

def set_seamless(model, on):
    for module in model.modules():
        if not isinstance(module, nn.Conv2d):
            continue
        module.padding_mode = "circular" if on else "zeros"
        if hasattr(module, "_conv_forward"):
            fn = circular_forward if on else nn.Conv2d._conv_forward
            module._conv_forward = fn.__get__(module, nn.Conv2d)

def diffusion_callback(pipe, step_index, timestep, callback_kwargs):
    latents = callback_kwargs["latents"]
    steps = pipe.num_timesteps
    if step_index == int(steps * 0.8):
        set_seamless(pipe.unet, True)
        set_seamless(pipe.vae, True)
    if step_index < int(steps * 0.8):
        shift = latents.shape[-1] // 2
        latents = torch.roll(latents, shifts=(shift, shift), dims=(2, 3))
    callback_kwargs["latents"] = latents
    return callback_kwargs

device, dtype = pick_device()
pipe = StableDiffusionPipeline.from_pretrained(
    "Arrexel/pattern-diffusion", torch_dtype=dtype
)
pipe.scheduler = DDPMScheduler.from_config(pipe.scheduler.config)
set_seamless(pipe.unet, False)
set_seamless(pipe.vae, False)
pipe = pipe.to(device)
image = pipe(
    prompt="hoa nhỏ trên nền sáng",
    num_inference_steps=50 if device != "cpu" else 20,
    width=1024 if device != "cpu" else 512,
    height=1024 if device != "cpu" else 512,
    callback_on_step_end=diffusion_callback,
).images[0]
image.save("hoa-van.png")`;

export const TEXTILE_NOTE = `Notebook hoa-van-textile.ipynb
  regular  = main_regular.ipynb
  irregular = main_irregular.ipynb

Weight tự tải:
  sd-legacy/stable-diffusion-inpainting
  stabilityai/sd-vae-ft-mse
  h94/IP-Adapter  ip-adapter_sd15.safetensors

regular: khung 512, mẫu 256, padding vòng từ 40%, nhân latent từ 60%, scale 0.4, 60 bước
irregular: khung 1024, mẫu 512, padding vòng từ 15%, không nhân latent, scale 0.5, 100 bước
GPU NVIDIA, hoặc Apple MPS, hoặc Colab Runtime GPU. Không có GPU thì CPU, chậm hơn.`;

export const RECRAFT_NOTE = `Cloudflare Workers AI
  model: recraft/recraftv4-pro-vector
  POST /accounts/{account}/ai/run/recraft/recraftv4-pro-vector
  body: { "prompt": "...", "size": "1024x1024" }
  khoảng 0,30 USD / ảnh

Replicate
  model: recraft-ai/recraft-v4-pro-svg
  đầu ra: SVG sửa được như Illustrator`;

