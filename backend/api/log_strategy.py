from flask import Flask, request

app = Flask(__name__)

@app.route('/log_strategy', methods=['POST'])
def log_strategy():
    data = request.json
    print(f"Logging strategy: {data}")
    return {"status": "ok"}, 200

if __name__ == "__main__":
    app.run(port=5000)
