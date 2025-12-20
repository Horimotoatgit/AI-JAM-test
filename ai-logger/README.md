# AI Logger - LLM入出力データロガー

ChatGPT、Gemini、ClaudeなどのLLMの入出力をローカルファイルに記録するChrome拡張機能です。

## 機能

- ChatGPT (chat.openai.com, chatgpt.com) の入出力を記録
- Google Gemini (gemini.google.com) の入出力を記録
- Claude (claude.ai) の入出力を記録
- ローカルのFastAPIサーバーでJSONL形式でログを保存
- サービスごと、日付ごとにログファイルを分類

## 必要環境

### Rocky Linux

```bash
# Python 3とpipのインストール
sudo dnf install python3 python3-pip

# (オプション) より良いアイコン生成のため
sudo dnf install ImageMagick
```

## セットアップ

### 1. サーバーの起動

```bash
cd ai-logger
chmod +x start_server.sh
./start_server.sh
```

サーバーは `http://127.0.0.1:8788` で起動します。

#### サーバーコマンド

```bash
./start_server.sh start       # フォアグラウンドで起動（デフォルト）
./start_server.sh background  # バックグラウンドで起動
./start_server.sh stop        # サーバー停止
./start_server.sh status      # ステータス確認
./start_server.sh help        # ヘルプ表示
```

### 2. Chrome拡張機能のインストール

1. Chromeで `chrome://extensions/` を開く
2. 右上の「デベロッパーモード」を有効化
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. `ai-logger/extension` フォルダを選択

### 3. アイコンの生成（オプション）

より良いアイコンを使用したい場合:

```bash
cd ai-logger/extension/icons
sudo dnf install ImageMagick
./generate_icons.sh
```

## 使用方法

1. サーバーを起動
2. Chrome拡張機能のアイコンをクリックして設定を確認
3. ChatGPT、Gemini、Claudeにアクセスして会話
4. 入出力が自動的にログに記録される

## ログファイル

ログは `ai-logger/logs/` に保存されます:

```
logs/
├── chatgpt/
│   ├── chatgpt_2024-01-15.jsonl
│   └── chatgpt_2024-01-16.jsonl
├── gemini/
│   └── gemini_2024-01-15.jsonl
└── claude/
    └── claude_2024-01-15.jsonl
```

各行は以下の形式のJSONです:

```json
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "chatgpt",
  "type": "input",
  "content": "ユーザーの入力テキスト",
  "url": "https://chat.openai.com/c/xxx",
  "conversation_id": "xxx",
  "metadata": {},
  "logged_at": "2024-01-15T10:30:01.000Z"
}
```

## API エンドポイント

| エンドポイント | メソッド | 説明 |
|---------------|---------|------|
| `/` | GET | サーバー情報 |
| `/health` | GET | ヘルスチェック |
| `/log` | POST | ログエントリを追加 |
| `/log/batch` | POST | 複数のログを一括追加 |
| `/logs` | GET | 全ログファイル一覧 |
| `/logs/{service}` | GET | サービス別のログ取得 |
| `/logs/{service}` | DELETE | サービス別のログ削除 |

## トラブルシューティング

### サーバーに接続できない

1. サーバーが起動しているか確認: `./start_server.sh status`
2. ポート8788が使用可能か確認: `ss -tlnp | grep 8788`
3. ファイアウォール設定を確認

### ログが記録されない

1. Chrome拡張機能のポップアップで「接続済み」と表示されているか確認
2. 対象サービスのチェックボックスが有効か確認
3. ブラウザのコンソール (F12) でエラーを確認

### Rocky Linuxでpython3-venvがない場合

```bash
sudo dnf install python3-pip
# venvは通常python3に含まれていますが、ない場合はpipを直接使用
```

## ライセンス

MIT License
