"""Generate Part A2 pacing & difficulty charts from auto-player CSV and event logs."""
import csv
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

TOOLS_DIR = Path(__file__).resolve().parent
REVIEW_DIR = TOOLS_DIR.parent
LOGS_DIR = REVIEW_DIR / "logs"
CHARTS_DIR = REVIEW_DIR / "charts"
CHARTS_DIR.mkdir(parents=True, exist_ok=True)

# Devlog palette
BG = "#10142A"
SURFACE = "#171C35"
TEXT = "#FFF0CF"
QUIET = "#B8C0D4"
ORANGE = "#EF9347"
SAGE = "#83A89A"
RUSSET = "#C45C4B"
BLUE = "#5FB3F0"
CREAM = "#F2D7A1"
TEAL = "#3E7775"

RUNS = [
    ("3d_run1_real_first", "3D 1x (Real, First)", ORANGE),
    ("3d_run2_2x_first", "3D 2x (First)", SAGE),
    ("3d_run3_2x_random", "3D 2x (Random)", BLUE),
    ("3d_run2_4x_first", "3D 4x (First)", CREAM),
    ("3d_run3_4x_random", "3D 4x (Random)", RUSSET),
]


def load_run(name):
    rows = []
    with (LOGS_DIR / f"{name}.csv").open() as f:
        for r in csv.DictReader(f):
            rows.append({
                "game_sec": float(r["game_sec"]),
                "age": float(r["age"]),
                "hp": float(r["hp"]),
                "enemies_alive": int(r["enemies_alive"]),
                "enemies_near_5m": int(r["enemies_near_5m"]),
                "kills": int(r["kills"]),
                "xp": float(r["xp"]),
                "level": int(r["level"]),
                "fps": float(r["fps"]),
            })
    ev = json.loads((LOGS_DIR / f"{name}_events.json").read_text())
    return rows, ev


def style_ax(ax, title, xlabel, ylabel):
    ax.set_facecolor(SURFACE)
    ax.set_title(title, color=TEXT, fontsize=13, fontweight="bold", pad=10)
    ax.set_xlabel(xlabel, color=QUIET, fontsize=10)
    ax.set_ylabel(ylabel, color=QUIET, fontsize=10)
    ax.tick_params(colors=QUIET, labelsize=9)
    for sp in ax.spines.values():
        sp.set_color(TEAL)
    ax.grid(True, color="#303750", alpha=0.55, linestyle="--", linewidth=0.7)


def main():
    data = {name: load_run(name) for name, _, _ in RUNS}

    # Chart 1: Age at Death per Run (with 2D comparison reference lines)
    fig, ax = plt.subplots(figsize=(8.5, 4.6), facecolor=BG)
    labels = [lbl for _, lbl, _ in RUNS]
    ages = [float(data[n][1]["death"].get("age", data[n][1]["summary"]["final_age"])) for n, _, _ in RUNS]
    colors = [col for _, _, col in RUNS]
    bars = ax.bar(labels, [a - 40.0 for a in ages], bottom=40.0, color=colors, edgecolor=TEXT, linewidth=0.8, width=0.55)
    for bar, a in zip(bars, ages):
        ax.text(bar.get_x() + bar.get_width() / 2, a + 0.15, f"Age {a:.1f}", ha="center", va="bottom", color=TEXT, fontsize=9.5, fontweight="bold")
    ax.axhline(43.0, color=CREAM, linestyle=":", linewidth=1.2, label="2D New Hire Orientation ends (Age 43)")
    ax.axhline(45.0, color=RUSSET, linestyle="--", linewidth=1.2, label="First Boss (2D) / First Doors (3D): Age 45")
    style_ax(ax, "Age Reached per Auto-Player Run (Fresh Save, No 401k)", "Run", "Age Reached (Starts at 40)")
    ax.set_ylim(40, 47.5)
    plt.xticks(rotation=15, ha="right")
    ax.legend(facecolor=BG, edgecolor=TEAL, labelcolor=TEXT, fontsize=8.5, loc="upper right")
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "chart1_age_at_death.png", dpi=140, facecolor=BG)
    plt.close(fig)

    # Chart 2: Enemies Alive Over Age (3D runs + 2D/3D wave spawn rate)
    fig, ax = plt.subplots(figsize=(8.8, 4.8), facecolor=BG)
    for name, lbl, col in RUNS:
        rows, _ = data[name]
        ax.plot([r["age"] for r in rows], [r["enemies_alive"] for r in rows], label=lbl, color=col, linewidth=2.1, marker="o", markersize=2.5)
    ax.axvline(42.0, color=QUIET, linestyle=":", linewidth=1.0)
    ax.text(42.05, 118, "Wave 2 (42)\n820ms + Spam/Donut", color=QUIET, fontsize=8)
    ax.axvline(43.5, color=QUIET, linestyle=":", linewidth=1.0)
    ax.text(43.55, 118, "Wave 3 (43.5)\n700ms", color=QUIET, fontsize=8)
    ax.axvline(45.0, color=RUSSET, linestyle="--", linewidth=1.0)
    ax.text(45.05, 118, "Wave 4 (45)\n520ms + Doors", color=RUSSET, fontsize=8)
    style_ax(ax, "Enemies Alive on Screen vs Age (3D Auto-Player)", "Age", "Enemies Alive")
    ax.set_xlim(40, 46.2)
    ax.set_ylim(0, 138)
    ax.legend(facecolor=BG, edgecolor=TEAL, labelcolor=TEXT, fontsize=8.5, loc="upper left")
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "chart2_enemies_over_age.png", dpi=140, facecolor=BG)
    plt.close(fig)

    # Chart 3: HP Over Age (highlighting damage spikes)
    fig, ax = plt.subplots(figsize=(8.8, 4.8), facecolor=BG)
    for name, lbl, col in RUNS:
        rows, ev = data[name]
        ax.plot([r["age"] for r in rows], [r["hp"] for r in rows], label=lbl, color=col, linewidth=2.1)
    # Mark major damage spikes on 3d_run2_2x_first
    ax.annotate("Spike: -5 HP in 4.7s\n(33 enemies)", xy=(41.88, 7), xytext=(42.4, 9.8),
                color=RUSSET, fontsize=8.5, fontweight="bold",
                arrowprops=dict(arrowstyle="->", color=RUSSET, lw=1.2))
    ax.annotate("Spike: -4 HP in 1.0s\n(127 enemies, Late Fee)", xy=(45.62, 1), xytext=(43.9, 3.8),
                color=RUSSET, fontsize=8.5, fontweight="bold",
                arrowprops=dict(arrowstyle="->", color=RUSSET, lw=1.2))
    style_ax(ax, "Artie HP Over Age (12 Max HP, Fresh Save)", "Age", "HP")
    ax.set_xlim(40, 46.2)
    ax.set_ylim(0, 13)
    ax.legend(facecolor=BG, edgecolor=TEAL, labelcolor=TEXT, fontsize=8.5, loc="upper right")
    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "chart3_hp_over_age.png", dpi=140, facecolor=BG)
    plt.close(fig)

    # Chart 4: Time Between Level-Ups & 3D vs 2D Early XP Pacing
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(10.2, 4.5), facecolor=BG)
    # Left: level-up timestamps in 3d_run2_2x_first (the deepest run)
    ev2 = data["3d_run2_2x_first"][1]
    lu_times = [0.0] + [lu["game_sec"] for lu in ev2["level_ups"]] + [ev2["death"]["game_sec"]]
    intervals = [lu_times[i + 1] - lu_times[i] for i in range(len(lu_times) - 1)]
    int_labels = ["Start -> L2", "L2 -> L3", "L3 -> L4", "L4 -> Death\n(no L5)"]
    bar_cols = [ORANGE, SAGE, BLUE, RUSSET]
    b1 = ax1.bar(int_labels, intervals, color=bar_cols, edgecolor=TEXT, linewidth=0.8, width=0.55)
    for b, val in zip(b1, intervals):
        ax1.text(b.get_x() + b.get_width() / 2, val + 3, f"{val:.0f}s", ha="center", va="bottom", color=TEXT, fontsize=9, fontweight="bold")
    ax1.axhline(60, color=CREAM, linestyle="--", linewidth=1.1, label="Target max gap (60s in pickups.js)")
    style_ax(ax1, "3D Run 2 (2x): Game Seconds Between Level-Ups", "Interval", "Game Seconds")
    ax1.set_ylim(0, 175)
    ax1.legend(facecolor=BG, edgecolor=TEAL, labelcolor=TEXT, fontsize=8, loc="upper left")

    # Right: Theoretical time to kill a Bill (3D vs 2D New Hire Orientation)
    categories = ["2D New Hire\n(Runs 1-2, Age<43)\nBill HP=2", "3D Fresh Save\n(No New Hire)\nBill HP=3", "3D + Dark Roast\n(Level 3+ Coffee)\n2 dmg/hit"]
    ttk = [2 * 0.65, 3 * 0.65, 2 * 0.65]
    b2 = ax2.bar(categories, ttk, color=[SAGE, RUSSET, ORANGE], edgecolor=TEXT, linewidth=0.8, width=0.5)
    for b, val in zip(b2, ttk):
        ax2.text(b.get_x() + b.get_width() / 2, val + 0.05, f"{val:.2f}s", ha="center", va="bottom", color=TEXT, fontsize=9.5, fontweight="bold")
    style_ax(ax2, "Time to Pay Off 1 Bill (Coffee Splash 0.65s CD)", "Build / Mode", "Seconds per Bill")
    ax2.set_ylim(0, 2.5)

    fig.tight_layout()
    fig.savefig(CHARTS_DIR / "chart4_levelup_and_2d_vs_3d.png", dpi=140, facecolor=BG)
    plt.close(fig)
    print("Generated 4 PNG charts in", CHARTS_DIR)


if __name__ == "__main__":
    main()
