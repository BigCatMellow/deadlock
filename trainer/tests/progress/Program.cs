using OrbTrainer;

string file = Environment.GetEnvironmentVariable("PRACTICE_PROGRESS_FILE")!;
int bad = 0;
void Check(string name, bool ok) { Console.WriteLine($"{(ok ? "PASS" : "FAIL")}  {name}"); if (!ok) bad++; }
string[] Now() => File.ReadAllLines(file);
bool Soon(Func<bool> ready) { for (int i = 0; i < 40; i++) { try { if (ready()) return true; } catch (IOException) { } Thread.Sleep(200); } return false; }

Progress.Add("aim", 10, "first, with a comma");
Check("the first round makes the file", Now() is [var one] && one.EndsWith(",aim,10.00,first  with a comma"));
Check("the usual score is the average", Progress.Usual("aim") == 10);

using (new FileStream(file, FileMode.Open, FileAccess.ReadWrite, FileShare.None)) { // like a spreadsheet program does
	Progress.Add("aim", 20, "second"); Progress.Session("lane", 1, "early"); Progress.Session("lane", 2, "late");
	Check("a file that can't be read gives no usual score", Progress.Usual("aim") == null);
}
Check("after it is free every round is there once, the old one too", Soon(() => Now().Length == 3) && Now()[0].Contains("first") && Now()[1].Contains("second") && Now()[2].EndsWith("lane,2.00,late"));

using (new FileStream(file + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.ReadWrite)) { // the window is adding a quiz round
	Progress.Add("aim", 30, "third"); File.AppendAllText(file, "2026-01-01 10:00:00,shop,70.00,7 of 10 right\r\n");
}
Check("a quiz round from the window is not lost", Soon(() => Now().Length == 5) && Now().Count(l => l.Contains(",shop,")) == 1 && Now()[4].Contains("third"));

Progress.Session("lane", 3, "later");
Check("the lane keeps one line", Now().Count(l => l.Contains(",lane,")) == 1 && Now()[^1].EndsWith("lane,3.00,later"));
return bad;
