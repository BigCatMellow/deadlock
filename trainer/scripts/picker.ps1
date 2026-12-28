# The window where you pick what to practice. Returns "lane|Hero,Lane", "map_name|" or, for the doors and the endless waves, "pop|Hero,Lane|Orbs,Rival". For parry, "parry|Hero,Lane|on" with fakes. For dodge, "dodge|Hero,Lane|Bebop" or mixed. The shopping quiz runs right here. Nothing if you close it.
# -Snapshot draws the window to a picture instead of showing it (used by the tests).
param([string]$Last = 'Haze,Middle', [string]$Snapshot, [string]$TestPick, [object[]]$Maps = @(), [string]$Mode = 'lane', [string]$Orbs = 'All,Off', [string]$Fakes = 'off', [string]$Enemy = 'mixed', [string]$Progress, [switch]$ShowProgress, [string]$TestShop, [string]$TestClick, [string]$Window = '2354,1300')
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
$root = Split-Path $PSScriptRoot
$hero, $lane = $Last -split ','
if ($lane -notin 'Left', 'Middle', 'Right') { $lane = 'Middle' }

[xml]$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Deadlock Practice" ResizeMode="CanResize" MinWidth="900" MinHeight="620" WindowStartupLocation="CenterScreen"
        Background="#14181A" FontFamily="Segoe UI">
  <WindowChrome.WindowChrome><WindowChrome CaptionHeight="40" ResizeBorderThickness="7" GlassFrameThickness="0,0,0,1" CornerRadius="0" UseAeroCaptionButtons="False"/></WindowChrome.WindowChrome>
  <Window.Resources>
    <Style x:Key="Frame" TargetType="Button">
      <Setter Property="Width" Value="46"/><Setter Property="Height" Value="34"/><Setter Property="Focusable" Value="False"/><Setter Property="WindowChrome.IsHitTestVisibleInChrome" Value="True"/>
      <Setter Property="Background" Value="#35342f"/><Setter Property="Foreground" Value="#D0B581"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="Button">
          <Border x:Name="B" Background="Transparent" CornerRadius="3" Margin="2">
            <Path x:Name="P" Data="{Binding Tag, RelativeSource={RelativeSource TemplatedParent}}" Stroke="{TemplateBinding Foreground}" StrokeThickness="2" StrokeStartLineCap="Round" StrokeEndLineCap="Round" StrokeLineJoin="Round" HorizontalAlignment="Center" VerticalAlignment="Center"/>
          </Border>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="{Binding Background, RelativeSource={RelativeSource TemplatedParent}}"/><Setter TargetName="P" Property="Stroke" Value="#FFEFD7"/></Trigger>
            <Trigger Property="IsPressed" Value="True"><Setter TargetName="B" Property="Opacity" Value="0.7"/></Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
    <Style x:Key="Quiet" TargetType="RepeatButton">
      <Setter Property="Focusable" Value="False"/><Setter Property="IsTabStop" Value="False"/>
      <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="RepeatButton"><Border Background="Transparent"/></ControlTemplate></Setter.Value></Setter>
    </Style>
    <Style x:Key="Grip" TargetType="Thumb">
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="Thumb">
          <Border x:Name="B" Background="#7E6B47" BorderBrush="#D0B581" BorderThickness="1" CornerRadius="3" Margin="2,0"/>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#D0B581"/></Trigger>
            <Trigger Property="IsDragging" Value="True"><Setter TargetName="B" Property="Background" Value="#F0DCA8"/></Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
    <Style TargetType="ScrollBar">
      <Setter Property="Width" Value="14"/><Setter Property="MinWidth" Value="14"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="ScrollBar">
          <Grid Background="Transparent">
            <Border Width="4" HorizontalAlignment="Center" BorderBrush="#5d5440" BorderThickness="1,0"/>
            <Track x:Name="PART_Track" IsDirectionReversed="True">
              <Track.DecreaseRepeatButton><RepeatButton Style="{StaticResource Quiet}" Command="ScrollBar.PageUpCommand"/></Track.DecreaseRepeatButton>
              <Track.Thumb><Thumb Style="{StaticResource Grip}"/></Track.Thumb>
              <Track.IncreaseRepeatButton><RepeatButton Style="{StaticResource Quiet}" Command="ScrollBar.PageDownCommand"/></Track.IncreaseRepeatButton>
            </Track>
          </Grid>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
    <Style x:Key="Pick" TargetType="RadioButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Background" Value="#2b2926"/>
      <Setter Property="Foreground" Value="#e9dfcb"/>
      <Setter Property="FontFamily" Value="Bahnschrift, Segoe UI"/>
      <Setter Property="FontStretch" Value="SemiCondensed"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="RadioButton">
          <Border x:Name="B" Background="{TemplateBinding Background}" BorderBrush="#49463e" BorderThickness="2" CornerRadius="3" Margin="3">
            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/>
          </Border>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#3f3c36"/></Trigger>
            <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="B" Property="BorderBrush" Value="#b9beac"/></Trigger>
            <Trigger Property="IsChecked" Value="True">
              <Setter TargetName="B" Property="BorderBrush" Value="#F0DCA8"/><Setter TargetName="B" Property="Background" Value="#7E6B47"/>
            </Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
    <Style x:Key="Plate" TargetType="RadioButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="RadioButton">
          <Border x:Name="B" Background="#111010" BorderBrush="#49463e" BorderThickness="3" CornerRadius="3" Margin="2"><ContentPresenter x:Name="P" Opacity="0.8"/></Border>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="BorderBrush" Value="#8d7f5f"/><Setter TargetName="P" Property="Opacity" Value="1"/></Trigger>
            <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="B" Property="BorderBrush" Value="#b9beac"/></Trigger>
            <Trigger Property="IsChecked" Value="True"><Setter TargetName="B" Property="BorderBrush" Value="#F0DCA8"/><Setter TargetName="P" Property="Opacity" Value="1"/></Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
    </Style>
    <Style x:Key="Nav" TargetType="RadioButton">
      <Setter Property="Cursor" Value="Hand"/>
      <Setter Property="Foreground" Value="#cfc6b3"/>
      <Setter Property="FontFamily" Value="Bahnschrift, Segoe UI"/>
      <Setter Property="FontStretch" Value="SemiCondensed"/>
      <Setter Property="FontWeight" Value="SemiBold"/>
      <Setter Property="FontSize" Value="18"/>
      <Setter Property="Template"><Setter.Value>
        <ControlTemplate TargetType="RadioButton">
          <Border x:Name="B" Background="Transparent" BorderBrush="Transparent" BorderThickness="2" CornerRadius="3" Padding="6,1" Margin="2,0" RenderTransformOrigin="0.5,0.5"><ContentPresenter VerticalAlignment="Center"/></Border>
          <ControlTemplate.Triggers>
            <Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#35342f"/></Trigger>
            <Trigger Property="IsChecked" Value="True"><Setter TargetName="B" Property="Background" Value="#e5dbc4"/><Setter TargetName="B" Property="RenderTransform"><Setter.Value><RotateTransform Angle="-1.2"/></Setter.Value></Setter></Trigger>
            <Trigger Property="IsKeyboardFocused" Value="True"><Setter TargetName="B" Property="BorderBrush" Value="#d0b581"/></Trigger>
          </ControlTemplate.Triggers>
        </ControlTemplate>
      </Setter.Value></Setter>
      <Style.Triggers><Trigger Property="IsChecked" Value="True"><Setter Property="Foreground" Value="#24231f"/></Trigger></Style.Triggers>
    </Style>
    <Style x:Key="Head" TargetType="TextBlock">
      <Setter Property="FontFamily" Value="Bahnschrift, Segoe UI"/><Setter Property="FontStretch" Value="SemiCondensed"/><Setter Property="FontWeight" Value="Bold"/>
      <Setter Property="FontSize" Value="22"/><Setter Property="Foreground" Value="#b8b7a7"/><Setter Property="Margin" Value="4,12,0,6"/>
    </Style>
  </Window.Resources>
  <Border x:Name="Shell" Background="#191918" BorderBrush="#8d7a50" BorderThickness="2" CornerRadius="8" Padding="2">
  <Border x:Name="Inner" BorderBrush="#5d5440" BorderThickness="1" CornerRadius="5">
  <DockPanel>
  <Grid x:Name="Bar" DockPanel.Dock="Top" Height="36">
    <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition Width="Auto"/><ColumnDefinition/><ColumnDefinition Width="Auto"/></Grid.ColumnDefinitions>
    <Border Grid.Column="0" Height="4" Margin="14,0,12,0" BorderBrush="#7E6B47" BorderThickness="0,1"/>
    <StackPanel Grid.Column="1" Orientation="Horizontal"><Image x:Name="BarEmblem" Width="20" Height="20" Margin="0,0,9,0"/>
      <TextBlock Text="DEADLOCK PRACTICE" FontFamily="Bahnschrift, Segoe UI" FontStretch="SemiCondensed" FontWeight="Bold" FontSize="16" Foreground="#D0B581" VerticalAlignment="Center"/></StackPanel>
    <Border Grid.Column="2" Height="4" Margin="12,0,12,0" BorderBrush="#7E6B47" BorderThickness="0,1"/>
    <StackPanel Grid.Column="3" Orientation="Horizontal">
      <Button x:Name="Smaller" Style="{StaticResource Frame}" ToolTip="Minimize" Tag="M0,0 L12,0"/>
      <Button x:Name="Larger" Style="{StaticResource Frame}" ToolTip="Maximize" Tag="M0,0 L11,0 11,11 0,11 Z"/>
      <Button x:Name="Quit" Style="{StaticResource Frame}" ToolTip="Close" Background="#8a2f22" Tag="M0,0 L11,11 M11,0 L0,11"/>
    </StackPanel>
  </Grid>
  <Grid x:Name="Space">
  <Viewbox x:Name="Fit" StretchDirection="DownOnly">
  <DockPanel x:Name="Page" Background="#14181A">
    <Border x:Name="Menu" DockPanel.Dock="Left" Width="280" Background="#191918" BorderBrush="#49463e" BorderThickness="0,0,1,0" Padding="14,16,14,14">
      <DockPanel>
        <StackPanel DockPanel.Dock="Top">
          <StackPanel Orientation="Horizontal" HorizontalAlignment="Center"><Image x:Name="Emblem" Width="44" Height="44" Margin="0,0,10,0"/><Image x:Name="Wordmark" Width="170" VerticalAlignment="Center"/></StackPanel>
          <TextBlock Text="P R A C T I C E" FontFamily="Bahnschrift, Segoe UI" FontSize="13" Foreground="#b8b2a5" HorizontalAlignment="Center" Margin="0,6,0,10"/>
          <Border Height="1" Background="#49463e"/>
        </StackPanel>
        <RadioButton x:Name="Look" DockPanel.Dock="Bottom" GroupName="look" Style="{StaticResource Pick}" Height="52" FontSize="19" Content="MY PROGRESS"/>
        <ScrollViewer VerticalScrollBarVisibility="Auto" MaxHeight="1040" VerticalAlignment="Top"><StackPanel x:Name="Modes" Margin="0,2,0,8"/></ScrollViewer>
      </DockPanel>
    </Border>
  <Border x:Name="Back">
  <DockPanel x:Name="Main" Width="2030" Margin="22,20" LastChildFill="False">
    <Border DockPanel.Dock="Top" BorderBrush="#8b887b" BorderThickness="1" CornerRadius="4" Height="200" Margin="3,0,3,4">
      <Grid x:Name="Banner" ClipToBounds="True">
        <Border><Border.Background><LinearGradientBrush StartPoint="0,0" EndPoint="1,0"><GradientStop Color="#F2141817" Offset="0"/><GradientStop Color="#C0141817" Offset="0.5"/><GradientStop Color="#30141817" Offset="1"/></LinearGradientBrush></Border.Background></Border>
        <Image x:Name="BannerPic" Width="190" Height="190" HorizontalAlignment="Right" Margin="0,0,36,0"/>
        <StackPanel VerticalAlignment="Center" HorizontalAlignment="Left" Margin="34,0,0,0" Width="730">
          <TextBlock x:Name="Ask" FontFamily="Georgia" FontSize="50" FontWeight="Bold" Foreground="#f1e4c8" TextWrapping="Wrap"/>
          <StackPanel Width="250" Margin="2,8,0,10" HorizontalAlignment="Left"><Border Height="1" Background="#bca477"/><Border Height="1" Background="#bca477" Margin="0,2,0,0"/></StackPanel>
          <TextBlock x:Name="BannerWhat" FontSize="21" Foreground="#e9dfcb" TextWrapping="Wrap"/>
        </StackPanel>
      </Grid>
    </Border>
    <Button x:Name="Play" DockPanel.Dock="Bottom" Height="76" Margin="3,12,3,0" FontSize="28" FontWeight="Bold" FontFamily="Bahnschrift, Segoe UI" FontStretch="SemiCondensed" Foreground="#1b2418" IsDefault="True" Cursor="Hand">
        <Button.Template><ControlTemplate TargetType="Button">
          <Border x:Name="B" Background="#8fd694" BorderBrush="#d9f3d4" BorderThickness="2" CornerRadius="3"><ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center"/></Border>
          <ControlTemplate.Triggers><Trigger Property="IsMouseOver" Value="True"><Setter TargetName="B" Property="Background" Value="#b4eab4"/></Trigger></ControlTemplate.Triggers>
        </ControlTemplate></Button.Template>
    </Button>
    <StackPanel x:Name="ProgressPart" DockPanel.Dock="Top" Visibility="Collapsed" Width="1060"/>
    <StackPanel x:Name="ShopPart" DockPanel.Dock="Top" Visibility="Collapsed" Width="1060">
      <Border Background="#22211f" CornerRadius="3" Padding="22" Margin="3">
        <DockPanel>
          <Image x:Name="ShopHero" Width="150" Height="150" Margin="0,0,26,0"/>
          <StackPanel VerticalAlignment="Center">
            <TextBlock x:Name="ShopCount" FontSize="18" Foreground="#b8b2a5"/>
            <TextBlock x:Name="ShopAsk" FontSize="32" FontWeight="SemiBold" Foreground="White" TextWrapping="Wrap" Margin="0,6,0,0"/>
            <TextBlock x:Name="ShopWhat" Text="Which item helps you most?" FontSize="22" Foreground="#d0b581" Margin="0,8,0,0"/>
          </StackPanel>
        </DockPanel>
      </Border>
      <UniformGrid x:Name="ShopItems" Columns="4" Margin="0,10,0,0"/>
      <Border Background="#22211f" CornerRadius="3" Padding="22,16" Margin="3,13,3,3" MinHeight="136">
        <StackPanel VerticalAlignment="Center">
          <TextBlock x:Name="ShopResult" FontSize="26" FontWeight="SemiBold" TextWrapping="Wrap"/>
          <TextBlock x:Name="ShopWhy" FontSize="20" Foreground="#e9dfcb" TextWrapping="Wrap" Margin="0,4,0,0"/>
        </StackPanel>
      </Border>
      <Button x:Name="ShopNext" Height="76" Margin="3,10,3,3" FontSize="26" FontWeight="Bold" Cursor="Hand" Background="#8fd694" Content="NEXT"/>
    </StackPanel>
    <StackPanel x:Name="PickPart" DockPanel.Dock="Top">
    <StackPanel x:Name="HeroPart">
    <TextBlock Text="YOUR HERO" Style="{StaticResource Head}"/>
    <UniformGrid x:Name="Heroes" Columns="7" HorizontalAlignment="Left"/>
    <StackPanel x:Name="OrbPart">
    <TextBlock x:Name="OrbAsk" Text="WHICH ORBS, AND WHO AGAINST?" Style="{StaticResource Head}"/>
    <Grid>
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/><ColumnDefinition Width="30"/><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/></Grid.ColumnDefinitions>
      <RadioButton x:Name="All" GroupName="orbs" Style="{StaticResource Pick}" Height="58" FontSize="19" Content="All"/>
      <RadioButton x:Name="Green" Grid.Column="1" GroupName="orbs" Style="{StaticResource Pick}" Height="58" FontSize="19" Foreground="#8fd694" Content="Only green"/>
      <RadioButton x:Name="Orange" Grid.Column="2" GroupName="orbs" Style="{StaticResource Pick}" Height="58" FontSize="19" Foreground="#f0a35c" Content="Only orange"/>
      <RadioButton x:Name="Off" Grid.Column="4" GroupName="rival" Style="{StaticResource Pick}" Height="58" FontSize="19" Content="No rival"/>
      <RadioButton x:Name="Easy" Grid.Column="5" GroupName="rival" Style="{StaticResource Pick}" Height="58" FontSize="19" Content="Easy"/>
      <RadioButton x:Name="Medium" Grid.Column="6" GroupName="rival" Style="{StaticResource Pick}" Height="58" FontSize="19" Content="Medium"/>
      <RadioButton x:Name="Hard" Grid.Column="7" GroupName="rival" Style="{StaticResource Pick}" Height="58" FontSize="19" Content="Hard"/>
    </Grid>
    </StackPanel>
    <StackPanel x:Name="FakePart">
    <TextBlock Text="WHAT KIND OF PUNCHES?" Style="{StaticResource Head}"/>
    <Grid>
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition/></Grid.ColumnDefinitions>
      <RadioButton x:Name="NoFakes" GroupName="fakes" Style="{StaticResource Pick}" Height="58" FontSize="22" Content="Only real punches"/>
      <RadioButton x:Name="WithFakes" Grid.Column="1" GroupName="fakes" Style="{StaticResource Pick}" Height="58" FontSize="22" Content="Sometimes a fake"/>
    </Grid>
    </StackPanel>
    <StackPanel x:Name="EnemyPart">
    <TextBlock Text="WHO ATTACKS YOU?" Style="{StaticResource Head}"/>
    <UniformGrid x:Name="Enemies" Rows="1"/>
    </StackPanel>
    <StackPanel x:Name="LanePart">
    <TextBlock Text="YOUR LANE" Style="{StaticResource Head}"/>
    <Grid>
      <Grid.ColumnDefinitions><ColumnDefinition/><ColumnDefinition/><ColumnDefinition/></Grid.ColumnDefinitions>
      <RadioButton x:Name="Left" GroupName="lane" Style="{StaticResource Pick}" Height="58" FontSize="22" Content="Left"/>
      <RadioButton x:Name="Middle" Grid.Column="1" GroupName="lane" Style="{StaticResource Pick}" Height="58" FontSize="22" Content="Middle"/>
      <RadioButton x:Name="Right" Grid.Column="2" GroupName="lane" Style="{StaticResource Pick}" Height="58" FontSize="22" Content="Right"/>
    </Grid>
    </StackPanel>
    </StackPanel>
    </StackPanel>
  </DockPanel>
  </Border>
  </DockPanel>
  </Viewbox>
  </Grid>
  </DockPanel>
  </Border>
  </Border>
</Window>
'@
$w = [Windows.Markup.XamlReader]::Load((New-Object Xml.XmlNodeReader $xaml))
$w.Width = [Windows.SystemParameters]::WorkArea.Width * 0.92; $w.Height = [Windows.SystemParameters]::WorkArea.Height * 0.94
# Fills the window, whatever its size: the hero banners get as big as there is room for. Too small a window makes everything smaller.
function Set-Fit([double]$wide, [double]$high) {
  $page, $main, $menu, $heroes = 'Page', 'Main', 'Menu', 'Heroes' | ForEach-Object { $w.FindName($_) }
  if ($wide -lt 100 -or $high -lt 100) { return }
  $endless = [double]::PositiveInfinity; $n = [Math]::Max(1, $heroes.Children.Count); $shape = 162 / 480 # of a banner
  $chain = $heroes, $w.FindName('HeroPart'), $w.FindName('PickPart'), $main # what holds the banners remembers its old size otherwise
  $s = [Math]::Max([double]1, 1384 / $wide)
  foreach ($try in 1..6) {
    $across = $wide * $s - 324; $down = $high * $s
    $main.Width = $across; $heroes.Width = $across; $heroes.Height = 0
    $chain | ForEach-Object { $_.InvalidateMeasure() }; $main.Measure([Windows.Size]::new($endless, $endless)); $rest = $main.DesiredSize.Height
    $menu.InvalidateMeasure(); $menu.Measure([Windows.Size]::new(280, $endless)); $need = [Math]::Max($rest, $menu.DesiredSize.Height)
    $best = 0
    foreach ($c in 3..12) {
      $rows = [Math]::Ceiling($n / $c); $cell = [Math]::Min($across / $c, (($down - $rest) / $rows - 10) / $shape + 10)
      if ($cell -gt $best) { $best = $cell; $columns = $c }
    }
    if ($best -lt 165) { $columns = 6; $best = $across / 6 } # no room at this size
    $rows = [Math]::Ceiling($n / $columns); $tall = $rows * (($best - 10) * $shape + 10)
    if ($w.FindName('HeroPart').Visibility -eq 'Visible' -and $w.FindName('PickPart').Visibility -eq 'Visible') { $need = [Math]::Max($need, $rest + $tall) }
    if ($need -le $down + 1) { break }
    $s *= $need / $down
  }
  $heroes.Columns = $columns; $heroes.Height = $tall; $heroes.Width = [Math]::Min($across, $columns * $best * 1.12) # a little wider than the picture is fine
  $page.Width = $across + 324; $page.Height = [Math]::Max($down, $need)
  $chain + $page | ForEach-Object { $_.InvalidateMeasure() }
}
$script:fitting = $false
function Update-Fit { # once, after all changes are in
  if ($script:fitting -or $Snapshot) { return }
  $script:fitting = $true
  [void]$w.Dispatcher.BeginInvoke([Action] { $script:fitting = $false; $space = $w.FindName('Space'); Set-Fit $space.ActualWidth $space.ActualHeight }, [Windows.Threading.DispatcherPriority]::Loaded)
}
$w.FindName('Space').Add_SizeChanged({ Update-Fit })
# Our own frame (the user's wish, 2026-12-28). Windows still does the dragging, snapping and resizing.
$w.FindName('Smaller').Add_Click({ $w.WindowState = 'Minimized' }); $w.FindName('Quit').Add_Click({ $w.Close() })
$w.FindName('Larger').Add_Click({ $w.WindowState = $(if ($w.WindowState -eq 'Maximized') { 'Normal' } else { 'Maximized' }) })
$w.Add_StateChanged({ # a maximized window sticks out over the screen's edge a little, and has no round corners
  $big = $w.WindowState -eq 'Maximized'; $shell = $w.FindName('Shell')
  $shell.Margin = $(if ($big) { 7 } else { 0 }); $shell.CornerRadius = $(if ($big) { 0 } else { 8 }); $w.FindName('Larger').ToolTip = $(if ($big) { 'Restore' } else { 'Maximize' })
})
foreach ($part in 'PickPart', 'HeroPart', 'OrbPart', 'FakePart', 'EnemyPart', 'LanePart', 'ShopPart', 'ProgressPart') { $w.FindName($part).Add_IsVisibleChanged({ Update-Fit }) }
$grid = $w.FindName('Heroes'); $play = $w.FindName('Play'); $style = $w.FindResource('Pick')
$script:pick = $null; $names = @{}; $tiles = @{}

$script:chosen = 'lane'
. "$PSScriptRoot\practices.ps1"
function Update-Play { $play.Content = if ($script:chosen -eq 'shop') { 'START THE SHOPPING QUIZ' } elseif ($ours.Contains($script:chosen)) { "PLAY $($titles[$script:chosen].ToUpper()) AS $("$($names[$script:heroId])".ToUpper())" } else { "PLAY $($titles[$script:chosen].ToUpper())" } }

function New-Picture($file, $w, $h, $fit) {
  $img = New-Object Windows.Media.Imaging.BitmapImage
  $img.BeginInit(); $img.CacheOption = 'OnLoad'; $img.DecodePixelWidth = $w * 2; $img.UriSource = [Uri]$file; $img.EndInit()
  New-Object Windows.Controls.Image -Property @{ Source = $img; Width = $w; Height = $h; Stretch = $fit }
}
# One of the game's icons in the colour of the words next to it (cream, or dark on the picked one).
function New-Glyph($file, $w, $h) {
  $shape = New-Object Windows.Shapes.Rectangle -Property @{ Width = $w; Height = $h }
  $shape.OpacityMask = New-Object Windows.Media.ImageBrush -Property @{ ImageSource = (New-Picture $file $w $h 'Uniform').Source; Stretch = 'Uniform' }
  $colour = New-Object Windows.Data.Binding 'Foreground'
  $colour.RelativeSource = New-Object Windows.Data.RelativeSource ([Windows.Data.RelativeSourceMode]::FindAncestor, [Windows.Controls.RadioButton], 1)
  [void]$shape.SetBinding([Windows.Shapes.Shape]::FillProperty, $colour)
  $shape
}
function Add-Icon($button, $pic) { # in front of the words of a button
  $b = $w.FindName($button); $row = New-Object Windows.Controls.StackPanel -Property @{ Orientation = 'Horizontal' }
  $words = New-Object Windows.Controls.TextBlock -Property @{ Text = "$($b.Content)"; VerticalAlignment = 'Center'; Margin = '10,0,0,0' }
  [void]$row.Children.Add($pic); [void]$row.Children.Add($words); $b.Content = $row
}
function Get-Drawing($id) { $n = if ($drawings[$id]) { $drawings[$id] } elseif ($id -eq 'lane') { 'lane' } else { $pictures[$id] }; $f = "$root\assets\portal\$n.png"; if (Test-Path $f) { $f } }
function Set-Banner($title, $text, $scene, $drawing) {
  $w.FindName('Ask').Text = $title; $w.FindName('BannerWhat').Text = $text
  $w.FindName('BannerPic').Source = $(if ($drawing) { (New-Picture $drawing 190 190 'Uniform').Source })
  $w.FindName('Banner').Background = $(if ($scene) { New-Object Windows.Media.ImageBrush -Property @{ ImageSource = (New-Picture $scene 1060 230 'Fill').Source; Stretch = 'UniformToFill' } })
}
function Show-Banner { # for the chosen practice
  $id = $script:chosen
  if ($ours.Contains($id)) { Set-Banner $ours[$id] $what[$id] "$root\assets\ui\scene-$($scenes[$id]).jpg" (Get-Drawing $id) }
  else { Set-Banner $titles[$id] 'Your own map, from the mod manager.' $mapPictures[$id] $null }
}
$w.FindName('Emblem').Source = (New-Picture "$root\assets\ui\emblem.png" 44 44 'Uniform').Source; $w.FindName('BarEmblem').Source = $w.Icon = $w.FindName('Emblem').Source; $w.FindName('Wordmark').Source = (New-Picture "$root\assets\ui\wordmark.png" 170 30 'Uniform').Source
$w.FindName('Back').Background = New-Object Windows.Media.ImageBrush -Property @{ ImageSource = (New-Picture "$root\assets\ui\back.jpg" 700 400 'Fill').Source; Stretch = 'UniformToFill' }
$titles = @{}; $modeTiles = @{}; $mapPictures = @{}; $modes = $w.FindName('Modes')
function Add-Group($name) { # a small gold title between double lines
  $g = New-Object Windows.Controls.DockPanel -Property @{ Margin = '4,7,4,2' }
  foreach ($side in 10, 0) {
    $l = New-Object Windows.Controls.Border -Property @{ Height = 4; BorderBrush = '#7e6b47'; BorderThickness = '0,1,0,1'; VerticalAlignment = 'Center' }
    if ($side) { $l.Width = $side; [void]$g.Children.Add($l); [void]$g.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = $name; FontSize = 13; FontWeight = 'Bold'; FontFamily = 'Bahnschrift, Segoe UI'; Foreground = '#bca477'; Margin = '8,0' })) } else { [void]$g.Children.Add($l) }
  }
  [void]$modes.Children.Add($g)
}
foreach ($m in $Maps) { $titles[$m.Map] = $m.Title; $mapPictures[$m.Map] = Get-MapPicture $m }
foreach ($k in $ours.Keys) { $titles[$k] = $ours[$k] }
foreach ($group in $groups.Keys) {
 if (-not @($groups[$group]).Count) { continue }
 Add-Group $group
 foreach ($id in $groups[$group]) {
  $m = [pscustomobject]@{ Map = $id; Title = $titles[$id] }
  $box = New-Object Windows.Controls.StackPanel -Property @{ Orientation = 'Horizontal'; Height = 24 }
  $draw = if ($ours.Contains($id)) { Get-Drawing $id }
  if ($draw) { $pic = New-Glyph ($draw -replace 'portal\\([\w-]+)\.png$', 'ui\nav-$1.png') 46 23 } else { $pic = New-Object Windows.Controls.Border -Property @{ Width = 46 } }
  [void]$box.Children.Add($pic)
  [void]$box.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = "$($m.Title)".ToUpper(); VerticalAlignment = 'Center'; Margin = '10,0,0,0'; MaxWidth = 172; TextTrimming = 'CharacterEllipsis' }))
  $tile = New-Object Windows.Controls.RadioButton -Property @{ GroupName = 'mode'; Style = $w.FindResource('Nav'); Content = $box; Tag = $m.Map }
  $tile.Add_Click({ if ($w.FindName('PickPart').Visibility -ne 'Visible') { Switch-Page $false } })
  $tile.Add_Checked({ param($s) $script:chosen = $s.Tag; Show-Banner; $race = $s.Tag -in 'wave', 'escape', 'urn', 'stay', 'team', 'chase', 'hold', 'missing', 'boss'; foreach ($p in @('HeroPart', "$($ours.Keys | Where-Object { $_ -ne 'shop' })"), @('LanePart', 'lane duel'), @('EnemyPart', 'dodge'), @('OrbPart', 'pop wave escape urn stay team chase hold missing boss'), @('FakePart', 'parry'), @('All', 'pop'), @('Green', 'pop'), @('Orange', 'pop'), @('Off', 'pop')) { $w.FindName($p[0]).Visibility = $(if ($s.Tag -in ($p[1] -split ' ')) { 'Visible' } else { 'Collapsed' }) }; $w.FindName('OrbAsk').Text = $(if ($s.Tag -eq 'wave') { 'HOW GOOD IS THE RIVAL?' } elseif ($s.Tag -in 'escape', 'urn') { 'HOW GOOD IS THE ONE WHO CHASES YOU?' } elseif ($race) { 'HOW GOOD ARE THEY?' } else { 'WHICH ORBS, AND WHO AGAINST?' }); if ($race -and $w.FindName('Off').IsChecked) { $w.FindName('Easy').IsChecked = $true }; Update-Play })
  $modeTiles[$m.Map] = $tile; [void]$modes.Children.Add($tile)
 }
}
foreach ($h in Import-Csv "$root\assets\heroes.csv" -Header Id, Name | Sort-Object Name) {
  $names[$h.Id] = $h.Name
  $plate = "$root\assets\hero-plates\$($h.Id).jpg" # the site's name plate: the name is in the picture
  if (Test-Path $plate) { $box = New-Picture $plate 240 81 'UniformToFill'; $box.Width = $box.Height = [double]::NaN; $box.VerticalAlignment = $box.HorizontalAlignment = 'Center' } # as big as its place
  else { # a new hero without one yet
    $box = New-Object Windows.Controls.StackPanel -Property @{ Orientation = 'Horizontal'; Height = 94 }
    [void]$box.Children.Add((New-Picture "$root\assets\heroes\$($h.Id).png" 90 90 'Uniform')); [void]$box.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = $h.Name; FontSize = 26; Foreground = '#e9dfcb'; VerticalAlignment = 'Center'; Margin = '6,0,0,0' }))
  }
  $tile = New-Object Windows.Controls.RadioButton -Property @{ GroupName = 'hero'; Style = $w.FindResource('Plate'); Content = $box; Tag = $h.Id }
  [Windows.Automation.AutomationProperties]::SetName($tile, $h.Name)
  $tile.Add_Checked({ param($s) $script:heroId = $s.Tag; Update-Play })
  $tiles[$h.Id] = $tile; [void]$grid.Children.Add($tile)
}
$enemyTiles = @{}
foreach ($id in 'mixed', 'Bebop', 'Atlas', 'Yamato', 'Orion', 'Astro', 'Synth', 'Viscous', 'Chrono') {
  $box = New-Object Windows.Controls.StackPanel -Property @{ Width = 106 }
  if ($id -eq 'mixed') { [void]$box.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = '?'; FontSize = 44; FontWeight = 'Bold'; Height = 64; HorizontalAlignment = 'Center'; Foreground = '#d0b581' })) }
  else { [void]$box.Children.Add((New-Picture "$root\assets\heroes\$id.png" 64 64 'Uniform')) }
  [void]$box.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = $(if ($id -eq 'mixed') { 'All of them' } else { $names[$id] }); FontSize = 15; HorizontalAlignment = 'Center'; Margin = '0,1,0,5' }))
  $tile = New-Object Windows.Controls.RadioButton -Property @{ GroupName = 'enemy'; Style = $style; Background = '#4a463d'; Content = $box; Tag = $id }
  $enemyTiles[$id] = $tile; [void]$w.FindName('Enemies').Children.Add($tile)
}
if (-not $enemyTiles.ContainsKey($Enemy)) { $Enemy = 'mixed' }
$enemyTiles[$Enemy].IsChecked = $true
if (-not $tiles.ContainsKey("$hero")) { $hero = 'Haze' }
$tiles[$hero].IsChecked = $true
$w.FindName($lane).IsChecked = $true
$o, $r = @($Orbs -split ',')[0, 1]; if ($o -notin 'All', 'Green', 'Orange') { $o = 'All' }; if ($r -notin 'Off', 'Easy', 'Medium', 'Hard') { $r = 'Off' }
$w.FindName($(if ($Fakes -eq 'on') { 'WithFakes' } else { 'NoFakes' })).IsChecked = $true
$w.FindName($o).IsChecked = $true; $w.FindName($r).IsChecked = $true

# "My progress": the last round of everything next to your usual, and what to do next.
. "$PSScriptRoot\progress.ps1"
function New-Text($text, $size, $color = '#e9dfcb') { New-Object Windows.Controls.TextBlock -Property @{ Text = $text; FontSize = $size; Foreground = $color; VerticalAlignment = 'Center'; TextWrapping = 'Wrap' } }
$rows = @(Get-Progress $Progress); $next = Get-NextPractice $rows
$list = $w.FindName('ProgressPart')
$tip = New-Object Windows.Controls.Border -Property @{ Background = '#3e4c3d'; CornerRadius = 3; Padding = '18,14'; Margin = '3,4,3,8'; Child = (New-Text "Practice this next: $($next.Name). $($next.Reason)" 22 '#FFFFFF') }
[void]$list.Children.Add($tip)
foreach ($p in $rows) {
  $line = New-Object Windows.Controls.Grid
  foreach ($size in 200, 500, 300) { [void]$line.ColumnDefinitions.Add((New-Object Windows.Controls.ColumnDefinition -Property @{ Width = $size })) }
  $color = @{ better = '#8fd694'; worse = '#f0a35c' }[$p.Trend]; if (-not $color) { $color = '#b8b2a5' }
  $cells = (New-Text $p.Name 19 '#FFFFFF'), (New-Text $p.Words 16), (New-Text $p.Verdict 16 $color)
  for ($i = 0; $i -lt 3; $i++) { [Windows.Controls.Grid]::SetColumn($cells[$i], $i); $cells[$i].Margin = '0,0,14,0'; [void]$line.Children.Add($cells[$i]) }
  [void]$list.Children.Add((New-Object Windows.Controls.Border -Property @{ Background = '#22211f'; CornerRadius = 3; Padding = '18,3'; Margin = '3,2'; MinHeight = 35; Child = $line }))
}
function Switch-Page([bool]$progress) {
  $w.FindName('ProgressPart').Visibility = $(if ($progress) { 'Visible' } else { 'Collapsed' }); $w.FindName('PickPart').Visibility = $(if ($progress) { 'Collapsed' } else { 'Visible' }); $w.FindName('ShopPart').Visibility = 'Collapsed'
  $w.FindName('Look').Content = $(if ($progress) { 'BACK' } else { 'MY PROGRESS' }); $play.Visibility = $(if ($progress) { 'Collapsed' } else { 'Visible' })
  if ($progress) { Set-Banner 'My progress' 'Your last round of everything, next to your usual.' "$root\assets\ui\scene-heroes.jpg" $null } else { Show-Banner }
  $w.FindName('Look').IsChecked = $false
}
$w.FindName('Look').Add_Click({ Switch-Page ($w.FindName('PickPart').Visibility -eq 'Visible') })
if (-not $modeTiles.ContainsKey($Mode)) { $Mode = 'lane' }
$modeTiles[$Mode].IsChecked = $true
if ($ShowProgress) { Switch-Page $true }
# The shopping quiz. One question at a time, no clock.
. "$PSScriptRoot\shop.ps1"
function Show-Question {
  $q = $script:round[$script:asked]; $script:answered = $false
  $w.FindName('ShopHero').Source = (New-Picture "$root\assets\heroes\$($q.Hero).png" 150 150 'Uniform').Source
  $w.FindName('ShopCount').Text = "Question $($script:asked + 1) of $($script:round.Count). $($script:correct) right so far."
  $w.FindName('ShopAsk').Text = $q.Problem; $w.FindName('ShopWhat').Visibility = 'Visible'
  $w.FindName('ShopResult').Text = ''; $w.FindName('ShopWhy').Text = ''; $w.FindName('ShopNext').Visibility = 'Hidden'
  $items = $w.FindName('ShopItems'); $items.Children.Clear()
  foreach ($id in $q.Choices) {
    $box = New-Object Windows.Controls.StackPanel -Property @{ Margin = '0,10' }
    [void]$box.Children.Add((New-Picture "$root\assets\items\$id.png" 96 96 'Uniform'))
    [void]$box.Children.Add((New-Object Windows.Controls.TextBlock -Property @{ Text = $itemNames[$id]; FontSize = 20; HorizontalAlignment = 'Center'; Margin = '0,8,0,0' }))
    $tile = New-Object Windows.Controls.RadioButton -Property @{ GroupName = 'item'; Style = $style; Content = $box; Tag = $id }
    $tile.Add_Checked({ param($s) Set-Answer $s.Tag }); [void]$items.Children.Add($tile)
  }
}
function Set-Answer($id) {
  if ($script:answered) { return }
  $script:answered = $true; $q = $script:round[$script:asked]; $ok = $id -eq $q.Item; if ($ok) { $script:correct++ }
  $r = $w.FindName('ShopResult'); $r.Text = $(if ($ok) { "Yes! $($itemNames[$q.Item])." } else { "Not this time. $($itemNames[$q.Item]) helps more." }); $r.Foreground = $(if ($ok) { '#8fd694' } else { '#f0a35c' })
  $w.FindName('ShopWhy').Text = $q.Why + $(if ($q.Also.Count) { " Also good against this hero: $($q.Also -join ', ')." })
  foreach ($t in $w.FindName('ShopItems').Children) { $t.IsHitTestVisible = $false; $t.Opacity = $(if ($t.Tag -eq $q.Item) { 1 } else { 0.4 }) }
  $n = $w.FindName('ShopNext'); $n.Content = $(if ($script:asked + 1 -lt $script:round.Count) { 'NEXT' } else { 'HOW DID I DO?' }); $n.Visibility = 'Visible'
}
function Start-Shop {
  $script:round = @(New-ShopRound); $script:asked = 0; $script:correct = 0; $script:shopOver = $false; $modeTiles['shop'].IsChecked = $true
  Switch-Page $false; $w.FindName('PickPart').Visibility = 'Collapsed'; $w.FindName('ShopPart').Visibility = 'Visible'; $w.FindName('ShopNext').Content = 'NEXT'
  $w.FindName('Look').Content = 'BACK'; $play.Visibility = 'Collapsed'
  Show-Question
}
$w.FindName('ShopNext').Add_Click({
  if ($script:shopOver) { Start-Shop; return }
  $script:asked++
  if ($script:asked -lt $script:round.Count) { Show-Question; return }
  $script:shopOver = $true; $n = $script:round.Count; $score = 100 * $script:correct / $n
  if ($Progress) { Add-Content -LiteralPath $Progress ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:yyyy-MM-dd HH:mm:ss},shop,{1:F2},{2} of {3} right', (Get-Date), $score, $script:correct, $n)) }
  $w.FindName('ShopCount').Text = 'All done.'; $w.FindName('ShopAsk').Text = "$($script:correct) of $n right"; $w.FindName('ShopWhat').Visibility = 'Collapsed'; $w.FindName('ShopItems').Children.Clear()
  $w.FindName('ShopResult').Text = 'Remember the idea, not the list'; $w.FindName('ShopResult').Foreground = '#8fd694'
  $w.FindName('ShopWhy').Text = 'See what is killing you. Bullets, spirit damage, healing, stuns or flying: there is an item against each of them.'
  $w.FindName('ShopNext').Content = 'AGAIN'
})
$play.Add_Click({
  if ($script:chosen -eq 'shop') { Start-Shop; return }
  $l = 'Left', 'Middle', 'Right' | Where-Object { $w.FindName($_).IsChecked }
  $o = 'All', 'Green', 'Orange' | Where-Object { $w.FindName($_).IsChecked }; $r = 'Off', 'Easy', 'Medium', 'Hard' | Where-Object { $w.FindName($_).IsChecked }
  $script:pick = if ($script:chosen -in 'pop', 'wave', 'escape', 'urn', 'stay', 'team', 'chase', 'hold', 'missing', 'boss') { "$script:chosen|$script:heroId,$l|$o,$r" } elseif ($script:chosen -eq 'parry') { "parry|$script:heroId,$l|$(if ($w.FindName('WithFakes').IsChecked) { 'on' } else { 'off' })" } elseif ($script:chosen -eq 'dodge') { "dodge|$script:heroId,$l|$($enemyTiles.Values | Where-Object IsChecked | ForEach-Object Tag)" } elseif ($ours.Contains($script:chosen)) { "$script:chosen|$script:heroId,$l" } else { "$script:chosen|" }; $w.Close()
})
foreach ($b in 'Left', 'Middle', 'Right') { Add-Icon $b (New-Picture "$root\assets\portal\$b.png" 36 36 'Uniform') }
foreach ($b in 'All', 'Green', 'Orange') { Add-Icon $b (New-Glyph "$root\assets\ui\nav-orbs.png" 26 26) }
foreach ($b in 'Easy', 'Medium', 'Hard') { Add-Icon $b (New-Glyph "$root\assets\ui\nav-$b.png" 32 26) }
Add-Icon 'NoFakes' (New-Glyph "$root\assets\ui\nav-parry.png" 32 28); Add-Icon 'WithFakes' (New-Glyph "$root\assets\ui\nav-trick.png" 32 28)
if ($TestPick) { $th, $tl = $TestPick -split ','; $tiles[$th].IsChecked = $true; $w.FindName($tl).IsChecked = $true }
if ($TestClick) { $modeTiles[$TestClick].IsChecked = $true; $modeTiles[$TestClick].RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent)); if ($w.FindName('PickPart').Visibility -ne 'Visible' -or $w.FindName('Play').Visibility -ne 'Visible') { return 'still on the other page' } }
if ($TestShop) { # answers everything, every third one wrong. "question" or "answer" stops there, for a picture
  Start-Shop
  while (-not $script:shopOver -and $TestShop -ne 'question') {
    $want = $script:round[$script:asked].Item; $pickIt = @($w.FindName('ShopItems').Children | Where-Object { ($_.Tag -eq $want) -eq ($script:asked % 3 -ne 2) })[0]; $pickIt.IsChecked = $true
    if ($TestShop -eq 'answer') { break }
    $w.FindName('ShopNext').RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
  }
}
if ($Snapshot) {
  $page = $w.FindName('Shell'); $w.Content = $null; $wide, $high = $Window -split ',' | ForEach-Object { [double]$_ }
  $page.Resources = $w.Resources; [Windows.Documents.TextElement]::SetFontFamily($page, 'Segoe UI')
  Set-Fit ($wide - 10) ($high - 46) # without the frame
  $page.Measure([Windows.Size]::new($wide, $high)); $page.Arrange([Windows.Rect]::new(0, 0, $wide, $high)); $page.UpdateLayout()
  $bmp = New-Object Windows.Media.Imaging.RenderTargetBitmap ([int]$page.ActualWidth), ([int]$page.ActualHeight), 96, 96, ([Windows.Media.PixelFormats]::Pbgra32)
  $bmp.Render($page); $enc = New-Object Windows.Media.Imaging.PngBitmapEncoder; $enc.Frames.Add([Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $fs = [IO.File]::Create($Snapshot); $enc.Save($fs); $fs.Close()
  if ($TestShop) { return "shop $($script:correct) of $($script:round.Count)" }
  $play.RaiseEvent([Windows.RoutedEventArgs]::new([Windows.Controls.Primitives.ButtonBase]::ClickEvent))
} else { $w.Add_ContentRendered({ [void]$w.Activate() }); [void]$w.ShowDialog() }
$script:pick
