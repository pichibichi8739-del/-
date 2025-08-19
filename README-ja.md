# LINE 経済ニュース要約Bot（Vercel）

- LINE Messaging API + Vercel Functions + KV
- 「今日/ニュース」で即時返信
- 「購読」で朝7:00(JST)に自動配信（Cron）、「解除」で停止
- OpenAIキー未設定で“無料モード”（RSS見出し＋リンク）

## デプロイ手順（最短）
1. このフォルダをGitHubへアップロード → Vercel「Import Git Repository」→ Deploy
2. Vercel → Settings → Environment Variables に以下を設定
   - LINE_CHANNEL_SECRET
   - LINE_CHANNEL_ACCESS_TOKEN
   - NEWS_RSS_FEEDS（任意）
   - TIMEZONE=Asia/Tokyo
   ※ OPENAI_API_KEY は未設定のままでOK（無料モード）
3. Vercel → Storage → KV を Create & Attach
4. LINE Developers → Webhook URL = https://<your-vercel>.vercel.app/api/webhook
   → Use webhook: ON, Verify: Success

## エンドポイント
- /api/webhook … 受信・返信
- /api/cron … 朝7:00(JST)配信用（vercel.json の cron で毎日実行）
- /api/health … 動作確認 ({ ok: true })

## コマンド
- 購読 / 解除
- 今日 / ニュース
