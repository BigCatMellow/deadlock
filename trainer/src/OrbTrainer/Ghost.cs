using System.Drawing;
using System.Globalization;
using System.Numerics;
using DeadworksManaged.Api;

namespace OrbTrainer;

/// <summary>Your best timed run, shown as an orange light that runs along with you. Saved next to your best time.</summary>
internal sealed class Ghost(string file) {
	private const float Every = 0.1f; // seconds between remembered places

	private List<Vector3> _best = new(), _run = new();
	private List<float> _bestAt = new(), _runAt = new(); // when each light was reached
	private bool _loaded;
	private CBeam? _light;
	private CPointWorldText? _name;

	public bool Known { get { Load(); return _best.Count > 1; } }

	/// <summary>After a map change the old lights are gone already.</summary>
	public void Forget() { _light = null; _name = null; }

	public void Start() {
		_run = new(); _runAt = new();
		Hide();
		if (!Known) return;
		_light = CBeam.Create(_best[0], _best[0] + Tall, 14, Color.FromArgb(255, 160, 60));
		_name = Sign.Put("YOUR BEST", _best[0] + Above, 90, Color.FromArgb(255, 180, 90), _best[0] - Vector3.UnitX);
	}

	private static readonly Vector3 Tall = new(0, 0, 95), Above = new(0, 0, 120);

	public void Tick(float time, Vector3 me) {
		while (_run.Count * Every <= time) _run.Add(me);
		if (_light is not { IsValid: true } light) return;
		var at = At(time);
		light.SetEndpoints(at, at + Tall);
		if (_name is { IsValid: true } name) Sign.Face(name, at + Above, me);
	}

	private Vector3 At(float time) {
		float i = Math.Clamp(time / Every, 0, _best.Count - 1);
		int a = (int)i, b = Math.Min(a + 1, _best.Count - 1);
		return Vector3.Lerp(_best[a], _best[b], i - a);
	}

	/// <summary>How far the light is from you right now. For the tests.</summary>
	public float Gap(Vector3 me) => _light is { IsValid: true } l ? Vector3.Distance(l.StartPosition, me) : -1;

	/// <summary>You reached a light. Seconds behind your best there, less than zero if ahead.</summary>
	public float? Pass(int light, float time) {
		_runAt.Add(time);
		return Known && light < _bestAt.Count ? time - _bestAt[light] : null;
	}

	/// <summary>This run was the best one yet.</summary>
	public void Keep() {
		_best = _run; _bestAt = _runAt;
		static string N(float v) => v.ToString("F2", CultureInfo.InvariantCulture);
		try { File.WriteAllLines(file, _best.Select(p => $"{N(p.X)} {N(p.Y)} {N(p.Z)}").Prepend(string.Join(' ', _bestAt.Select(N)))); }
		catch (Exception e) when (e is IOException or UnauthorizedAccessException) { Console.WriteLine($"[School] could not save the ghost: {e.Message}"); }
	}

	public void Hide() {
		if (_light is { IsValid: true } l) l.Remove();
		if (_name is { IsValid: true } n) n.Remove();
		Forget();
	}

	private void Load() {
		if (_loaded) return;
		_loaded = true;
		try {
			if (!File.Exists(file)) return;
			var lines = File.ReadAllLines(file).Select(l => l.Split(' ').Select(v => float.Parse(v, CultureInfo.InvariantCulture)).ToArray()).ToArray();
			_bestAt = [.. lines[0]];
			_best = [.. lines.Skip(1).Select(v => new Vector3(v[0], v[1], v[2]))];
		} catch (Exception e) when (e is IOException or FormatException or IndexOutOfRangeException) { _best = new(); _bestAt = new(); }
	}
}
