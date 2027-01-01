using SteamDatabase.ValvePak;
using ValveResourceFormat;
using ValveResourceFormat.ResourceTypes;
using ValveKeyValue;
using System.Text.Json;

using var pak = new Package();
pak.Read(args[0]);
Resource Read(string name) {
    pak.ReadEntry(pak.FindEntry(name) ?? throw new FileNotFoundException(name), out var bytes);
    var resource = new Resource();
    resource.Read(new MemoryStream(bytes));
    return resource;
}
using var layout = Read("panorama/layout/citadel_ui_shop_filters.vxml_c");
using var xml = ValveResourceFormat.IO.FileExtract.Extract(layout, null!);
File.WriteAllBytes(Path.Combine(args[1], "menus.xml"), xml.Data);
using var abilities = Read("scripts/abilities.vdata_c");
object Unpack(KVObject obj) => obj.ValueType switch {
    KVValueType.Collection => obj.Children.ToDictionary(x => x.Key, x => Unpack(x.Value)),
    KVValueType.Array => obj.Children.Select(x => Unpack(x.Value)).ToArray(),
    _ => obj.ToString()
};
var data = ((BinaryKV3)abilities.DataBlock).Data;
var items = data.Root.Children.Where(x => x.Key.StartsWith("upgrade_")).ToDictionary(x => x.Key, x => Unpack(x.Value));
File.WriteAllText(Path.Combine(args[1], "items.json"), JsonSerializer.Serialize(items));
