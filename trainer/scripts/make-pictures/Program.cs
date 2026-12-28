// Portal pages reference the installed game's art directly. No texture export is needed.
using System.Text;
using System.Text.Json;
using SteamDatabase.ValvePak;
using ValveKeyValue;
using ValveResourceFormat;
using ValveResourceFormat.ResourceTypes;

if (args.Length < 2) { Console.WriteLine("make-pictures <pak01_dir.vpk of Deadlock> <project folder>"); return 1; }
var (pakPath, root) = (args[0], args[1]);
using var pak = new Package(); pak.Read(pakPath);
byte[] FromGame(string path) { pak.ReadEntry(pak.FindEntry(path) ?? throw new FileNotFoundException(path), out var data); return data; }
string outDir = Path.Combine(root, "assets", "client", "panorama");
// --popup builds the three Looks controls. Keep the original checkmark
// metadata for B and C so the serializer under test is the same as before.
if (args.Contains("--popup")) {
	var sample = FromGame("panorama/images/icons/icon_checkmark.vsvg_c");
	using var template = new Resource();
	template.Read(new MemoryStream(sample));
	var vector = Blocks(sample);
	string dest = Path.Combine(outDir, "images", "orbpopup");
	Directory.CreateDirectory(dest);
	byte[] Repack(byte[] svg) {
		using var data = new MemoryStream();
		new Panorama(svg, []) { Resource = template }.Serialize(data);
		return Pack(vector.Head, [], ("RED2", vector.Parts["RED2"]), ("DATA", data.ToArray()));
	}
	void Save(string name, byte[] compiled, byte[] svg) {
		string path = Path.Combine(dest, name + ".vsvg_c");
		File.WriteAllBytes(path, compiled);
		using var check = new Resource();
		check.Read(path);
		using var decoded = ValveResourceFormat.IO.FileExtract.Extract(check, null!);
		if (check.ResourceType != ResourceType.PanoramaVectorGraphic || !svg.SequenceEqual(decoded.Data!))
			throw new InvalidDataException($"Vector did not round-trip: {path}");
		Console.WriteLine($"Source 2 Viewer read back {path} ({svg.Length} SVG bytes)");
	}
	// The control is a plain white circle. Preserve the exact XML bytes, including LF.
	var disc = FromGame("panorama/images/hud/ping/player_portrait_bg.vsvg_c");
	using var source = new Resource();
	source.Read(new MemoryStream(disc));
	var xml = ((Panorama)source.DataBlock).Data;
	Save("disc_original", disc, xml);
	Save("disc_repacked", Repack(xml), xml);
	var reload = Encoding.UTF8.GetBytes(File.ReadAllText(Path.Combine(root, "assets", "popup", "reload.svg")).ReplaceLineEndings("\n"));
	Save("reload_plain", Repack(reload), reload);
	return 0;
}
var pages = new Dictionary<string, byte[]>();
var layout = Blocks(FromGame("panorama/layout/hideout/hideout_in_world_text_label.vxml_c"));
var format = Kv3(layout.Parts["LaCo"]).Data.Header.Format;

// The HUD portrait disc provides contrast against both glowing door skins.
const string Disc = "panorama/images/hud/ping/player_portrait_bg.vsvg";
const string Cream = "#FFEFD7", Green = "#5CF2B0", Orange = "#FF9A3C", Purple = "#B48CFF", Gold = "#FFD35C";
void Badge(string name, string art, string rim, int size = 74, string ink = Cream) {
	pages.Add(name, Page((Disc, 100, rim), (Disc, 95, "#141C1B"), ("panorama/images/" + art, size, ink)));
}
void Full(string name, string art) => pages.Add(name, Page(("panorama/images/" + art, 100, null)));

Badge("warm", "icons/properties/condition_burn.vsvg", Green);
Badge("lane", "icons/icon_lanes.vsvg", Green, 84);
Badge("duel", "hud/headshot_psd.vtex", Green);
Badge("doors", "hud/abilities/doorman/doorman_doorway_psd.vtex", Green, 71);
Badge("wave", "npcs/trooper_psd.vtex", Green, 88, null);
Badge("save", "icons/properties/ammo.vsvg", Green, 78);
Badge("aim", "builds/citadel_build_tag_headshots.vsvg", Green);
Badge("dodge", "icons/properties/move_dodge.vsvg", Orange, 81);
Badge("parry", "icons/properties/melee_parry.vsvg", Orange, 80);
Badge("trick", "hud/abilities/viscous/viscous_goo_punch_psd.vtex", Orange, 70);
Badge("combo", "icons/properties/condition_chain.vsvg", Orange, 80);
Badge("fight", "hud/ping/ping_icon_question.vsvg", Orange);
Badge("escape", "hud/ping/ping_icon_retreat.vsvg", Orange, 76);
Badge("move", "hud/abilities/inferno_dash_psd.vtex", Purple, 69);
Badge("tour", "icons/icon_pin.vsvg", Purple);
Badge("farm", "npcs/neutral_bot_psd.vtex", Purple, 86, null);
Badge("push", "npcs/tier_2_boss_psd.vtex", Purple, 84, null);
Badge("urn", "minimap/soul_jar_marker_psd.vtex", Purple, 100, null);
Badge("shop", "icons/icon_cart.vsvg", Gold, 71);
Badge("team", "icons/icon_team.vsvg", Orange);
Badge("stay", "minimap/objective_icon_t2.vsvg", Orange);
Badge("chase", "hud/icons/skull.vsvg", Orange, 70);
Badge("hold", "hud/ping/ping_icon_defend.vsvg", Orange);
Badge("missing", "icons/icon_eye.vsvg", Green, 76);
Badge("backlane", "icons/icon_time_late.vsvg", Green);
Badge("items", "minimap/powerup_magic.vsvg", Gold, 71);
Badge("ride", "icons/properties/zipline.vsvg", Purple);
Badge("boss", "hud/icons/rejuvenator.vsvg", Purple, 78);

Badge("orbs", "hud/icons/icon_souls.vsvg", Cream);
Badge("green", "hud/icons/icon_souls.vsvg", Green, 74, Green);
Badge("orange", "hud/icons/icon_souls.vsvg", Orange, 74, Orange);
Badge("back", "icons/icon_leave.vsvg", Cream);
Badge("more", "icons/arrow_east.vsvg", Cream);
Badge("door", "hud/abilities/doorman/doorman_doorway2_psd.vtex", Cream, 70);
Badge("easy", "builds/citadel_build_tag_complexity_1.vsvg", Green, 73, null);
Badge("medium", "builds/citadel_build_tag_complexity_2.vsvg", Gold, 73, null);
Badge("hard", "builds/citadel_build_tag_complexity_3.vsvg", Orange, 73, null);
Full("left", "hud/icon_lane_yellow.vsvg");
Full("middle", "hud/icon_lane_blue.vsvg");
Full("right", "hud/icon_lane_green.vsvg");

// Some shop names differ from their internal filenames.
using var shop = JsonDocument.Parse(File.ReadAllBytes(Path.Combine(root, "assets", "shop.json")));
foreach (var item in shop.RootElement.GetProperty("items").EnumerateArray()) {
	string id = item.GetProperty("id").GetString();
	string stem = id switch { "extended-magazine" => "basic_magazine", "dispel-magic" => "debuff_remover", _ => id.Replace('-', '_') };
	string art = new[] { "weapon", "vitality", "spirit" }.Select(group => $"items/{group}/{stem}_psd.vtex")
		.Single(path => pak.FindEntry("panorama/images/" + path + "_c") != null);
	Full(id, art);
}
// The game still uses older names for some portraits, so look them up in its own hero list.
var heroes = Kv3(Blocks(FromGame("scripts/heroes.vdata_c")).Parts["DATA"]).Data.Root;
foreach (var hero in File.ReadAllLines(Path.Combine(root, "assets", "heroes.csv")).Where(l => l != "").Select(l => l.Split(',')[0].ToLowerInvariant())) {
	string found = All(heroes["hero_" + hero]).Select(Clean).FirstOrDefault(v => v.EndsWith("_vertical_psd.vtex") && pak.FindEntry(v + "_c") != null);
	if (found == null) throw new FileNotFoundException($"No portrait for {hero}");
	pages.Add("hero_" + hero, Page((found, 100, null)));
	if (args.Contains("-v")) Console.WriteLine($"{hero}: {found}");
}
// Resolve every resource and read back every page before replacing any files.
foreach (var (name, bytes) in pages) {
	var refs = All(Kv3(Blocks(bytes).Parts["LaCo"]).Data.Root).Where(p => p.StartsWith("panorama/images/")).ToArray();
	if (refs.Length == 0) throw new InvalidDataException(name);
	foreach (var path in refs)
		if (pak.FindEntry(path + "_c") == null) throw new FileNotFoundException($"{name}: {path}");
}
string folder = Path.Combine(outDir, "layout", "orbtrainer");
Directory.CreateDirectory(folder);
foreach (var (name, bytes) in pages) File.WriteAllBytes(Path.Combine(folder, name + ".vxml_c"), bytes);
Console.WriteLine($"{pages.Count} door layouts verified against the installed game.");
return 0;
static IEnumerable<string> All(KVObject o) => o == null ? [] : o.ValueType == KVValueType.String ? [(string)o] : o.ValueType is KVValueType.Collection or KVValueType.Array ? o.Children.SelectMany(c => All(c.Value)) : [];
static string Clean(string path) => path.Replace("panorama:", "").Trim('"').Replace("file://{images}/", "panorama/images/").Replace("s2r://", "").Replace(".psd", "_psd.vtex");

static (byte[] Head, Dictionary<string, byte[]> Parts) Blocks(byte[] file) {
	var parts = new Dictionary<string, byte[]>();
	int at = 8 + BitConverter.ToInt32(file, 8), count = BitConverter.ToInt32(file, 12);
	for (int i = 0; i < count; i++, at += 12) {
		int start = at + 4 + BitConverter.ToInt32(file, at + 4);
		parts[Encoding.ASCII.GetString(file, at, 4)] = file[start..(start + BitConverter.ToInt32(file, at + 8))];
	}
	return (file[4..8], parts);
}

// The container: size, versions, a list of blocks, and the blocks on 16 byte borders.
static byte[] Pack(byte[] versions, byte[] after, params (string Name, byte[] Data)[] blocks) {
	using var all = new MemoryStream(); using var w = new BinaryWriter(all);
	w.Write(0); w.Write(versions); w.Write(8); w.Write(blocks.Length);
	long list = all.Position; w.Write(new byte[12 * blocks.Length]);
	for (int i = 0; i < blocks.Length; i++) {
		while (all.Position % 16 != 0) w.Write((byte)0);
		long start = all.Position; w.Write(blocks[i].Data); long end = all.Position;
		long entry = list + i * 12; all.Position = entry;
		w.Write(Encoding.ASCII.GetBytes(blocks[i].Name)); w.Write((int)(start - entry - 4)); w.Write(blocks[i].Data.Length);
		all.Position = end;
	}
	long size = all.Position; w.Write(after); all.Position = 0; w.Write((int)size); // the pixels are not counted, and follow at once
	return all.ToArray();
}

static BinaryKV3 Kv3(byte[] block) { var kv = new BinaryKV3(BlockType.LaCo) { Resource = null, Offset = 0, Size = (uint)block.Length }; kv.Read(new BinaryReader(new MemoryStream(block))); return kv; }

byte[] Page(params (string Path, int Size, string Tint)[] layers) {
	static KVObject Node(string type, string name, params KVObject[] children) {
		var o = KVObject.Collection(); o.Add("eType", type); if (name != null) o.Add("name", name);
		if (children.Length == 1) o.Add("child", children[0]); else if (children.Length > 1) o.Add("vecChildren", KVObject.Array(children));
		return o;
	}
	static KVObject Attribute(string name, string value) => Node("PANEL_ATTRIBUTE", name, Node("PANEL_ATTRIBUTE_VALUE", value));
	const string Full = "width: 100%; height: 100%;";
	KVObject Image(string path, int size, string tint) {
		string style = size == 100 ? Full : $"width: {size}%; height: {size}%; horizontal-align: center; vertical-align: center;";
		if (tint != null) style += $" wash-color: {tint};";
		return Node("PANEL", "Image", Node("PANEL_ATTRIBUTE", "src", Node("REFERENCE_COMPILED", path)),
			Attribute("scaling", "stretch-to-fit-preserve-aspect"), Attribute("style", style));
	}
	var tree = Node("ROOT", null,
		Node("STYLES", null, Node("INCLUDE", null, Node("REFERENCE_COMPILED", "panorama/styles/citadel_base_styles.vcss"))),
		Node("PANEL", "Panel", [Attribute("hittest", "false"), Attribute("style", Full),
			.. layers.Select(l => Image(l.Path, l.Size, l.Tint))]));
	var ast = KVObject.Collection(); ast.Add("m_pRoot", tree);
	var top = KVObject.Collection(); top.Add("m_AST", ast);
	using var laco = new MemoryStream();
	new BinaryKV3(top, format, BlockType.LaCo) { Resource = null, SerializationVersion = 5, SerializationCompressionMethod = KV3BinaryCompressionMethod.Uncompressed }.Serialize(laco);
	return Pack(layout.Head, [], ("RED2", layout.Parts["RED2"]), ("DATA", new byte[6]), ("LaCo", laco.ToArray()));
}
