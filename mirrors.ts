export type Mode = "cn" | "org";
export const labels = { cn: "Alibaba Cloud (.cn)", org: "Cloudflare (.org)" };

function servers(text: string, section?: string) {
  let inside = !section;
  let found = false;
  const urls: string[] = [];
  for (const line of text.split("\n")) {
    const header = line.match(/^\s*\[([^\]]+)\]/);
    if (header) {
      inside = header[1] === section;
      if (!section || (inside && found)) return [];
      if (inside) found = true;
      continue;
    }
    if (!inside || /^\s*(#|$)/.test(line)) continue;
    const server = line.match(/^\s*Server\s*=\s*(\S+)\s*$/);
    if (!server) return [];
    urls.push(server[1]);
  }
  return urls;
}

const hosts: Record<string, string> = { stable: "stable-mirror", rc: "rc-mirror", edge: "mirror" };

export function inspect(conf: string, list: string, arch?: string) {
  const packages = servers(conf, "omarchy");
  const mirrors = servers(list);
  const channel = packages.map(url => url.match(/^https:\/\/pkgs\.omarchy\.org\/(stable|rc|edge)\//)?.[1])
    .find(Boolean) ?? "unknown";
  const host = mirrors[0]?.match(/^https:\/\/([^/]+)\//)?.[1] ?? "—";

  function source(urls: string[], org: string): Mode | null {
    if (urls.length === 1 && urls[0] === org) return "org";
    if (urls.length === 2 && urls[0] === org.replace(".org/", ".cn/") && urls[1] === org) return "cn";
    return null;
  }

  const pkg = source(packages, 'https://pkgs.omarchy.org/' + channel + '/$arch');
  const arm = host.startsWith("arm-");
  const prefix = arm ? "arm-" : "";
  const layout = arm ? "$arch/$repo" : "$repo/os/$arch";
  const repo = source(mirrors, `https://${prefix}${hosts[channel]}.omarchy.org/${layout}`);
  const compatible = arch === undefined || arch === (arm ? "aarch64" : "x86_64");
  const active = compatible && channel !== "unknown" && pkg === repo ? pkg : null;
  return { channel, host, active };
}
