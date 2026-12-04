import os
import random
from flask import Flask, jsonify, render_template, request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(
    __name__,
    template_folder=os.path.join(BASE_DIR, "templates"),
    static_folder=os.path.join(BASE_DIR, "public"),
    static_url_path="",
)


def generate_ladder(num_players: int, rows: int = 12, density: str = "normal"):
    """
    사다리 가로선(bridge) 데이터를 생성하고 각 참여자의 경로 및 최종 결과를 계산합니다.
    인접한 두 가로선이 같은 행(row)에 겹치지 않도록 보장합니다.
    """
    density_prob = {
        "easy": 0.28,
        "normal": 0.42,
        "hard": 0.56,
    }.get(density, 0.42)

    # bridges[row] = 해당 행에 가로선이 연결된 왼쪽 기둥 인덱스 리스트 (예: 0이면 0번-1번 연결)
    bridges = []
    for _ in range(rows):
        row_bridges = []
        col = 0
        while col < num_players - 1:
            if random.random() < density_prob:
                row_bridges.append(col)
                col += 2  # 인접 가로선 방지
            else:
                col += 1
        bridges.append(row_bridges)

    # 각 인접 기둥 쌍 사이에 최소 1개의 가로선이 있도록 보정 (재미를 위해)
    for col in range(num_players - 1):
        has_bridge = any(col in row_b for row_b in bridges)
        if not has_bridge:
            candidate_rows = [
                r
                for r in range(rows)
                if (col - 1) not in bridges[r] and (col + 1) not in bridges[r]
            ]
            if candidate_rows:
                chosen_row = random.choice(candidate_rows)
                bridges[chosen_row].append(col)
                bridges[chosen_row].sort()

    # 각 참여자별 경로(path) 및 최종 도착 열(end_col) 계산
    paths = []
    end_columns = []

    for start_col in range(num_players):
        cur_col = start_col
        # (col, step_y) 형식: step_y=0은 상단 출발점, 1..rows는 각 가로선 층, rows+1은 하단 도착점
        path = [{"col": cur_col, "row": 0}]

        for r in range(rows):
            row_y = r + 1
            path.append({"col": cur_col, "row": row_y})

            if cur_col in bridges[r]:
                cur_col += 1
                path.append({"col": cur_col, "row": row_y})
            elif (cur_col - 1) in bridges[r]:
                cur_col -= 1
                path.append({"col": cur_col, "row": row_y})

        path.append({"col": cur_col, "row": rows + 1})
        paths.append(path)
        end_columns.append(cur_col)

    return {
        "rows": rows,
        "bridges": bridges,
        "paths": paths,
        "end_columns": end_columns,
    }


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/generate", methods=["POST"])
def api_generate():
    data = request.get_json(silent=True) or {}
    players = data.get("players", [])
    results = data.get("results", [])
    density = data.get("density", "normal")

    if not isinstance(players, list) or not isinstance(results, list):
        return jsonify({"error": "참여자와 결과 목록 형식이 올바르지 않습니다."}), 400

    num_players = len(players)
    if num_players < 2 or num_players > 10:
        return jsonify({"error": "참여자 수는 2명에서 10명 사이여야 합니다."}), 400

    if len(results) != num_players:
        return jsonify({"error": "참여자 수와 결과 항목 수가 일치해야 합니다."}), 400

    cleaned_players = [
        str(p).strip() or f"참여자 {i + 1}" for i, p in enumerate(players)
    ]
    cleaned_results = [
        str(r).strip() or f"결과 {i + 1}" for i, r in enumerate(results)
    ]

    rows = 12 if num_players <= 6 else 15
    ladder_data = generate_ladder(num_players=num_players, rows=rows, density=density)

    matches = []
    for i, end_col in enumerate(ladder_data["end_columns"]):
        matches.append(
            {
                "player_index": i,
                "player": cleaned_players[i],
                "result_index": end_col,
                "result": cleaned_results[end_col],
            }
        )

    return jsonify(
        {
            "players": cleaned_players,
            "results": cleaned_results,
            "rows": ladder_data["rows"],
            "bridges": ladder_data["bridges"],
            "paths": ladder_data["paths"],
            "matches": matches,
        }
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
