export type Category = "wallet" | "dex" | "defi" | "bridge" | "nft" | "data" | "link";

export type ConnectKind = "evm" | "solana" | "cosmos" | "tron" | "web";

export type Site = {
  id: string;
  name: string;
  category: Category;
  url: string;
  blurb: string;
  kind: ConnectKind;
  rdns: string[];
};

export const CATEGORIES: { id: Category | "all"; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "wallet", label: "Ví" },
  { id: "dex", label: "DEX" },
  { id: "defi", label: "DeFi" },
  { id: "bridge", label: "Bridge" },
  { id: "nft", label: "NFT" },
  { id: "data", label: "Dữ liệu" },
  { id: "link", label: "Kết nối" },
];

export const SITES: Site[] = [
  { id: "metamask", name: "MetaMask", category: "wallet", url: "https://metamask.io", blurb: "Ví Ethereum. Trên điện thoại bấm kết nối để mở app đã cài, rồi cho phép xem địa chỉ.", kind: "evm", rdns: ["io.metamask"] },
  { id: "trust", name: "Trust Wallet", category: "wallet", url: "https://trustwallet.com", blurb: "Ví đa chuỗi. Trên điện thoại mở thẳng ứng dụng Trust đã cài.", kind: "evm", rdns: ["com.trustwallet.app"] },
  { id: "rabby", name: "Rabby Wallet", category: "wallet", url: "https://rabby.io", blurb: "Ví EVM hiện số dư theo từng mạng trước khi ký. Nối khi tiện ích đang mở.", kind: "evm", rdns: ["io.rabby"] },
  { id: "phantom", name: "Phantom", category: "wallet", url: "https://phantom.com", blurb: "Ví Solana, cũng mở Ethereum. Trên điện thoại mở app Phantom đã cài.", kind: "solana", rdns: ["app.phantom"] },
  { id: "coinbase", name: "Coinbase Wallet", category: "wallet", url: "https://www.coinbase.com/wallet", blurb: "Ví tự lưu khóa của Coinbase. Trên điện thoại mở app, không phải sàn.", kind: "evm", rdns: ["com.coinbase.wallet"] },
  { id: "okx", name: "OKX Wallet", category: "wallet", url: "https://www.okx.com/web3", blurb: "Ví đa chuỗi OKX. Trên điện thoại mở ứng dụng OKX đã cài.", kind: "evm", rdns: ["com.okex.wallet", "com.okx.wallet"] },
  { id: "safepal", name: "SafePal", category: "wallet", url: "https://www.safepal.com", blurb: "Ví SafePal. Nối khi đang mở trong trình duyệt của ví hoặc tiện ích.", kind: "evm", rdns: ["com.safepal"] },
  { id: "bitget", name: "Bitget Wallet", category: "wallet", url: "https://web3.bitget.com", blurb: "Ví Bitget. Trên điện thoại mở ứng dụng đã cài.", kind: "evm", rdns: ["com.bitget.web3", "com.bitkeep.wallet"] },
  { id: "tokenpocket", name: "TokenPocket", category: "wallet", url: "https://www.tokenpocket.pro", blurb: "Ví đa chuỗi TokenPocket. Trên điện thoại mở ứng dụng đã cài.", kind: "evm", rdns: ["pro.tokenpocket"] },
  { id: "keplr", name: "Keplr", category: "wallet", url: "https://www.keplr.app", blurb: "Ví Cosmos. Kết nối xin quyền xem địa chỉ trên Cosmos Hub.", kind: "cosmos", rdns: ["app.keplr"] },
  { id: "tronlink", name: "TronLink", category: "wallet", url: "https://www.tronlink.org", blurb: "Ví TRON. Trên điện thoại mở ứng dụng TronLink đã cài.", kind: "tron", rdns: ["org.tronlink"] },
  { id: "uniswap", name: "Uniswap", category: "dex", url: "https://app.uniswap.org", blurb: "Sàn giao ngay Ethereum và các mạng L2. Ký lệnh trên trang Uniswap.", kind: "web", rdns: [] },
  { id: "pancakeswap", name: "PancakeSwap", category: "dex", url: "https://pancakeswap.finance", blurb: "Sàn trên BNB Chain. Mở trang chính thức rồi nối ví ở đó.", kind: "web", rdns: [] },
  { id: "jupiter", name: "Jupiter", category: "dex", url: "https://jup.ag", blurb: "Bộ định tuyến swap Solana. Dùng Phantom hoặc ví Solana trên trang Jupiter.", kind: "web", rdns: [] },
  { id: "1inch", name: "1inch", category: "dex", url: "https://app.1inch.io", blurb: "Aggregator giá nhiều sàn EVM.", kind: "web", rdns: [] },
  { id: "raydium", name: "Raydium", category: "dex", url: "https://raydium.io", blurb: "Sàn AMM trên Solana.", kind: "web", rdns: [] },
  { id: "aave", name: "Aave", category: "defi", url: "https://app.aave.com", blurb: "Cho vay và vay tài sản. Rủi ro thanh lý nằm trên hợp đồng Aave.", kind: "web", rdns: [] },
  { id: "compound", name: "Compound", category: "defi", url: "https://app.compound.finance", blurb: "Thị trường cho vay Ethereum.", kind: "web", rdns: [] },
  { id: "lido", name: "Lido", category: "defi", url: "https://lido.fi", blurb: "Stake ETH nhận stETH. Đọc rủi ro peg trước khi gửi.", kind: "web", rdns: [] },
  { id: "pendle", name: "Pendle", category: "defi", url: "https://app.pendle.finance", blurb: "Tách lợi suất thành token gốc và token lãi.", kind: "web", rdns: [] },
  { id: "across", name: "Across", category: "bridge", url: "https://app.across.to", blurb: "Cầu chuyển tài sản giữa các mạng, tối ưu tốc độ.", kind: "web", rdns: [] },
  { id: "stargate", name: "Stargate", category: "bridge", url: "https://stargate.finance", blurb: "Cầu thanh khoản của LayerZero.", kind: "web", rdns: [] },
  { id: "lifi", name: "LI.FI", category: "bridge", url: "https://li.fi", blurb: "Bộ định tuyến cầu và swap. Giao diện người dùng là Jumper.", kind: "web", rdns: [] },
  { id: "debridge", name: "deBridge", category: "bridge", url: "https://app.debridge.finance", blurb: "Cầu cross-chain deBridge.", kind: "web", rdns: [] },
  { id: "opensea", name: "OpenSea", category: "nft", url: "https://opensea.io", blurb: "Chợ NFT nhiều mạng. Đăng nhập bằng ví trên OpenSea.", kind: "web", rdns: [] },
  { id: "magiceden", name: "Magic Eden", category: "nft", url: "https://magiceden.io", blurb: "Chợ NFT Solana, Bitcoin và EVM.", kind: "web", rdns: [] },
  { id: "blur", name: "Blur", category: "nft", url: "https://blur.io", blurb: "Chợ NFT Ethereum cho người giao dịch thường xuyên.", kind: "web", rdns: [] },
  { id: "tensor", name: "Tensor", category: "nft", url: "https://www.tensor.trade", blurb: "Chợ NFT Solana. Nối ví Solana trên Tensor.", kind: "web", rdns: [] },
  { id: "etherscan", name: "Etherscan", category: "data", url: "https://etherscan.io", blurb: "Trình khám phá Ethereum. Có địa chỉ thì mở thẳng sổ đó.", kind: "web", rdns: [] },
  { id: "solscan", name: "Solscan", category: "data", url: "https://solscan.io", blurb: "Trình khám phá Solana.", kind: "web", rdns: [] },
  { id: "dexscreener", name: "Dexscreener", category: "data", url: "https://dexscreener.com", blurb: "Giá và thanh khoản các cặp trên DEX.", kind: "web", rdns: [] },
  { id: "defillama", name: "DeFiLlama", category: "data", url: "https://defillama.com", blurb: "TVL và doanh thu giao thức, dữ liệu công khai.", kind: "web", rdns: [] },
  { id: "dune", name: "Dune", category: "data", url: "https://dune.com", blurb: "Bảng truy vấn on-chain do cộng đồng viết.", kind: "web", rdns: [] },
  { id: "walletconnect", name: "WalletConnect", category: "link", url: "https://walletconnect.com", blurb: "Chuẩn nối ví di động với trang web. Mỗi ví tự mở phiên khi bạn bấm kết nối.", kind: "web", rdns: [] },
  { id: "revoke", name: "Revoke.cash", category: "link", url: "https://revoke.cash", blurb: "Xem và thu hồi quyền chi tiêu token. Nên làm sau khi dùng DEX.", kind: "web", rdns: [] },
  { id: "chainlist", name: "Chainlist", category: "link", url: "https://chainlist.org", blurb: "Thêm mạng EVM vào ví bằng danh sách RPC công khai.", kind: "web", rdns: [] },
];

export type SavedLink = {
  siteId: string;
  address: string;
  network: string;
  at: number;
};

const CHAINS: Record<string, string> = {
  "0x1": "Ethereum",
  "0x38": "BNB Chain",
  "0x89": "Polygon",
  "0xa4b1": "Arbitrum",
  "0xa": "Optimism",
  "0x2105": "Base",
  "0xa86a": "Avalanche",
  "0xfa": "Fantom",
};

export function chainName(chainId: string): string {
  const id = chainId.toLowerCase();
  return CHAINS[id] ?? `Mạng ${id}`;
}

type Eip1193 = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  isMetaMask?: boolean;
  isRabby?: boolean;
  isCoinbaseWallet?: boolean;
  isOkxWallet?: boolean;
  isOKExWallet?: boolean;
  isTrust?: boolean;
  isTrustWallet?: boolean;
  isBitKeep?: boolean;
  isBitget?: boolean;
  isTokenPocket?: boolean;
  isSafePal?: boolean;
  isBraveWallet?: boolean;
  isPhantom?: boolean;
  providers?: Eip1193[];
};

type Announced = { info: { uuid: string; name: string; rdns: string }; provider: Eip1193 };

const announced: Announced[] = [];
const listeners = new Set<() => void>();
let listening = false;

function win(): Window & {
  ethereum?: Eip1193;
  okxwallet?: Eip1193;
  trustwallet?: Eip1193;
  coinbaseWalletExtension?: Eip1193;
  phantom?: { solana?: SolanaProvider; ethereum?: Eip1193 };
  solana?: SolanaProvider;
  keplr?: Keplr;
  tronLink?: { request?: (args: { method: string }) => Promise<unknown> };
  tronWeb?: { defaultAddress?: { base58?: string } };
} {
  return window as never;
}

type SolanaProvider = {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString: () => string } }>;
  disconnect?: () => Promise<void>;
  publicKey?: { toString: () => string } | null;
};

type Keplr = {
  enable: (chainId: string) => Promise<void>;
  getKey: (chainId: string) => Promise<{ bech32Address: string }>;
};

function notify() {
  for (const fn of listeners) fn();
}

export function watchProviders(onChange?: () => void) {
  if (typeof window === "undefined") return () => {};
  if (onChange) listeners.add(onChange);
  if (!listening) {
    listening = true;
    window.addEventListener("eip6963:announceProvider", ((event: Event) => {
      const detail = (event as CustomEvent<Announced>).detail;
      if (!detail?.info?.uuid) return;
      if (!announced.some((a) => a.info.uuid === detail.info.uuid)) announced.push(detail);
      notify();
    }) as EventListener);
    window.addEventListener("ethereum#initialized", notify);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
  }
  return () => {
    if (onChange) listeners.delete(onChange);
  };
}

export function isPhone(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Mac/i.test(ua));
}

function inWalletBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /MetaMask|Trust|CoinbaseWallet|OKApp|OKX|BitKeep|Bitget|TokenPocket|Phantom|SafePal|TronLink|Keplr/i.test(navigator.userAgent || "");
}

export function walletDeepLink(siteId: string, pageUrl: string): string | null {
  let page: URL;
  try {
    page = new URL(pageUrl);
  } catch {
    return null;
  }
  if (page.hostname === "localhost" || page.hostname === "127.0.0.1") return null;
  page.searchParams.set("vi", siteId);
  const target = page.toString();
  const encoded = encodeURIComponent(target);
  switch (siteId) {
    case "metamask":
      return `https://link.metamask.io/dapp/${page.host}${page.pathname}#vi=${siteId}`;
    case "trust":
      return `https://link.trustwallet.com/open_url?coin_id=60&url=${encoded}`;
    case "coinbase":
      return `https://go.cb-w.com/dapp?cb_url=${encoded}`;
    case "phantom":
      return `https://phantom.app/ul/browse/${encoded}?ref=${encodeURIComponent(page.origin)}`;
    case "okx":
      return `okx://wallet/dapp/url?dappUrl=${encoded}`;
    case "bitget":
      return `https://bkcode.vip?action=DApp&url=${encoded}`;
    case "tokenpocket":
      return `tpoutside://pull.activity?param=${encodeURIComponent(JSON.stringify({ url: target, chain: "ETH", source: "Honamduy" }))}`;
    case "tronlink":
      return `tronlinkoutside://pull.activity?param=${encodeURIComponent(JSON.stringify({ url: target, action: "open", protocol: "tronlink", version: "1.0" }))}`;
    default:
      return null;
  }
}

export function pendingWalletId(): string | null {
  if (typeof window === "undefined") return null;
  const query = new URLSearchParams(window.location.search).get("vi");
  if (query) return query;
  return new URLSearchParams(window.location.hash.replace(/^#/, "")).get("vi");
}

export function openInstalledWallet(siteId: string): boolean {
  if (typeof window === "undefined" || !isPhone()) return false;
  if (pendingWalletId() === siteId) return false;
  const href = walletDeepLink(siteId, window.location.href);
  if (!href) return false;
  window.location.assign(href);
  return true;
}

function legacyProviders(): Eip1193[] {
  const eth = win().ethereum;
  if (!eth) return [];
  if (Array.isArray(eth.providers) && eth.providers.length) return eth.providers;
  return [eth];
}

function allEvm(): Eip1193[] {
  const list: Eip1193[] = [];
  for (const item of announced) list.push(item.provider);
  list.push(...legacyProviders());
  const extra = [win().okxwallet, win().trustwallet, win().coinbaseWalletExtension, win().phantom?.ethereum];
  for (const provider of extra) if (provider) list.push(provider);
  return list.filter((provider, index) => list.indexOf(provider) === index);
}

function flagMatch(siteId: string, provider: Eip1193): boolean {
  switch (siteId) {
    case "metamask":
      return !!provider.isMetaMask && !provider.isRabby && !provider.isOkxWallet && !provider.isOKExWallet && !provider.isBraveWallet && !provider.isTrust && !provider.isTrustWallet && !provider.isCoinbaseWallet && !provider.isBitKeep && !provider.isTokenPocket && !provider.isSafePal && !provider.isPhantom;
    case "rabby":
      return !!provider.isRabby;
    case "coinbase":
      return !!provider.isCoinbaseWallet;
    case "okx":
      return !!(provider.isOkxWallet || provider.isOKExWallet);
    case "trust":
      return !!(provider.isTrust || provider.isTrustWallet);
    case "bitget":
      return !!(provider.isBitKeep || provider.isBitget);
    case "tokenpocket":
      return !!provider.isTokenPocket;
    case "safepal":
      return !!provider.isSafePal;
    case "phantom":
      return !!provider.isPhantom;
    default:
      return false;
  }
}

function findEvm(siteId: string): Eip1193 | null {
  const site = SITES.find((s) => s.id === siteId);
  const byRdns = announced.find((a) => site?.rdns.some((r) => a.info.rdns === r || a.info.rdns.includes(r)));
  if (byRdns) return byRdns.provider;
  if (siteId === "okx" && win().okxwallet) return win().okxwallet ?? null;
  if (siteId === "trust" && win().trustwallet) return win().trustwallet ?? null;
  if (siteId === "coinbase" && win().coinbaseWalletExtension) return win().coinbaseWalletExtension ?? null;
  const phantomEth = win().phantom?.ethereum;
  if (siteId === "phantom" && phantomEth) return phantomEth;
  return allEvm().find((p) => flagMatch(siteId, p)) ?? null;
}

function providerFor(siteId: string): Eip1193 | null {
  const exact = findEvm(siteId);
  if (exact) return exact;
  const providers = allEvm();
  if (!providers.length) return null;
  if (inWalletBrowser() || (isPhone() && providers.length === 1)) return providers[0] ?? null;
  return null;
}

function solanaProvider(): SolanaProvider | null {
  const phantomSol = win().phantom?.solana;
  if (phantomSol?.isPhantom) return phantomSol;
  if (win().solana?.isPhantom) return win().solana ?? null;
  return null;
}

export function detectInstalled(siteId: string): boolean {
  const site = SITES.find((s) => s.id === siteId);
  if (!site || site.kind === "web") return false;
  if (site.kind === "evm") return !!findEvm(siteId);
  if (site.kind === "solana") return !!solanaProvider();
  if (site.kind === "cosmos") return !!win().keplr;
  if (site.kind === "tron") return !!(win().tronLink || win().tronWeb);
  return false;
}

export function hasPhoneLink(siteId: string): boolean {
  return walletDeepLink(siteId, "https://app.honamduy.local/connect") != null;
}

export function explain(err: unknown): string {
  if (typeof err === "object" && err && "code" in err && (err as { code: number }).code === 4001) {
    return "Bạn đã từ chối trong ví.";
  }
  if (err instanceof Error && err.message) return err.message;
  return "Không kết nối được.";
}

async function readEvm(siteId: string, provider: Eip1193): Promise<SavedLink> {
  const accounts = (await provider.request({ method: "eth_requestAccounts" })) as string[];
  const address = accounts?.[0];
  if (!address) throw new Error("Ví không trả về địa chỉ.");
  const chainId = (await provider.request({ method: "eth_chainId" })) as string;
  return { siteId, address, network: chainName(chainId), at: Date.now() };
}

export async function connectSite(siteId: string): Promise<SavedLink | "opened"> {
  const site = SITES.find((s) => s.id === siteId);
  if (!site || site.kind === "web") throw new Error("Trang này mở trên tab mới, không nối trực tiếp tại đây.");
  if (site.kind === "evm") {
    const provider = providerFor(siteId);
    if (provider) return readEvm(siteId, provider);
    if (openInstalledWallet(siteId)) return "opened";
    if (isPhone()) throw new Error("Không mở được ứng dụng này từ trình duyệt. Hãy mở Honamduy trong trình duyệt của ví, rồi bấm Kết nối.");
    throw new Error("Chưa thấy ví trong trình duyệt này. Trên điện thoại hãy bấm Kết nối để mở ứng dụng đã cài.");
  }
  if (site.kind === "solana") {
    const provider = solanaProvider();
    if (!provider) {
      if (openInstalledWallet(siteId)) return "opened";
      throw new Error(isPhone() ? "Không mở được Phantom. Hãy mở trang này trong trình duyệt của Phantom rồi bấm Kết nối." : "Chưa thấy Phantom trong trình duyệt này.");
    }
    const res = await provider.connect();
    const address = res.publicKey?.toString() || provider.publicKey?.toString();
    if (!address) throw new Error("Phantom không trả về địa chỉ.");
    return { siteId, address, network: "Solana", at: Date.now() };
  }
  if (site.kind === "cosmos") {
    const keplr = win().keplr;
    if (!keplr) throw new Error(isPhone() ? "Hãy mở trang này trong ứng dụng Keplr rồi bấm Kết nối." : "Chưa thấy Keplr trong trình duyệt này.");
    await keplr.enable("cosmoshub-4");
    const key = await keplr.getKey("cosmoshub-4");
    return { siteId, address: key.bech32Address, network: "Cosmos Hub", at: Date.now() };
  }
  const tronLink = win().tronLink;
  const tronWeb = win().tronWeb;
  if (!tronLink && !tronWeb) {
    if (openInstalledWallet(siteId)) return "opened";
    throw new Error(isPhone() ? "Không mở được TronLink. Hãy mở trang trong ứng dụng TronLink rồi bấm Kết nối." : "Chưa thấy TronLink trong trình duyệt này.");
  }
  if (tronLink?.request) {
    await tronLink.request({ method: "tron_requestAccounts" });
  }
  const address = win().tronWeb?.defaultAddress?.base58;
  if (!address) throw new Error("TronLink chưa mở khóa hoặc chưa chọn ví.");
  return { siteId, address, network: "TRON", at: Date.now() };
}

export async function silentEvm(siteId: string): Promise<SavedLink | null> {
  const provider = findEvm(siteId);
  if (!provider) return null;
  try {
    const accounts = (await provider.request({ method: "eth_accounts" })) as string[];
    const address = accounts?.[0];
    if (!address) return null;
    const chainId = (await provider.request({ method: "eth_chainId" })) as string;
    return { siteId, address, network: chainName(chainId), at: Date.now() };
  } catch {
    return null;
  }
}

export function openUrl(site: Site, links: SavedLink[]): string {
  const evm = links.find((l) => SITES.find((s) => s.id === l.siteId)?.kind === "evm" && /^0x[a-fA-F0-9]{40}$/.test(l.address));
  const sol = links.find((l) => SITES.find((s) => s.id === l.siteId)?.kind === "solana" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(l.address));
  if (site.id === "revoke" && evm) return `https://revoke.cash/address/${evm.address}`;
  if (site.id === "etherscan" && evm) return `https://etherscan.io/address/${evm.address}`;
  if (site.id === "solscan" && sol) return `https://solscan.io/account/${sol.address}`;
  return site.url;
}
