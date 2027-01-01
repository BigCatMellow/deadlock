// Reads an installed Deadlock, changes nothing in it. "text": the files that say which sound belongs to what. "sounds <list>": the sounds in the list.
using SteamDatabase.ValvePak;
using ValveResourceFormat;
using ValveResourceFormat.ResourceTypes;

using var pak = new Package(); pak.Read(args[0]);
Resource Open(PackageEntry entry) { pak.ReadEntry(entry, out var data); var r = new Resource(); r.Read(new MemoryStream(data)); return r; }
if (args[2] == "text") {
	var wanted = pak.Entries["vsndevts_c"].Concat(pak.Entries["vdata_c"].Where(e => e.GetFullPath() is "scripts/heroes.vdata_c" or "scripts/abilities.vdata_c"));
	foreach (var e in wanted) { using var r = Open(e); File.WriteAllText(Path.Combine(args[1], e.GetFullPath().Replace('/', '~') + ".txt"), r.DataBlock.ToString()); }
} else {
	foreach (var line in File.ReadAllLines(args[3])) { // "<path in the game>|<name without extension>"
		var (path, name) = (line.Split('|')[0], line.Split('|')[1]);
		using var r = Open(pak.FindEntry(path + "_c") ?? throw new FileNotFoundException(path));
		var sound = (Sound)r.DataBlock;
		File.WriteAllBytes(Path.Combine(args[1], name + "." + sound.SoundType.ToString().ToLowerInvariant()), sound.GetSound());
	}
}
return 0;
