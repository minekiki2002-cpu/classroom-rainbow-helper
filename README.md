# 彩虹班級小幫手

這是一個童趣風格的班級經營靜態網頁工具，適合投影在教室螢幕上使用。

## 功能

- 倒數計時器：支援 1、3、5、10 分鐘快捷設定，也可以自訂分鐘與秒數。
- 聯絡簿內容區：可輸入今日聯絡簿，並調整文字顏色與文字大小。
- 抽號碼轉盤：可設定班級人數，也能略過指定號碼。
- 文字雲：學生送出回應後，資料寫入 Firebase Firestore，畫面即時整理成文字雲。

## Firebase

Firebase 專案目前設定在 `.firebaserc`：

```json
{
  "projects": {
    "default": "my-teaching-tools-383b0"
  }
}
```

網頁會讀取 `firebase-config.js`。如果設定仍是佔位文字，文字雲會以本機示範模式運作；填入 Firebase Web App 設定並部署 Firestore 規則後，文字雲會同步到 `wordcloud_words` 集合。

部署指令：

```bash
npx -y firebase-tools@latest deploy --only hosting,firestore:rules
```
