# chatrepo
Chat with your github repo with ChatGPT in Github Actions


<div align="center"> <img src="https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-08%2016.20.01.png" width = 800 /> </div>


## 概述

ChatRepo，基于ChatGPT，使用Github app + Probot + Vercel构建。


### 1）平台整体运行逻辑

1. 配置好git app
2. 用户提交issue
3. 仓库触发app运行
4. app向指定的webhook点，发用户的isseu相关参数
5. vercel serverless平台启动服务，开始计算
6. 最后把生成的答案写回issue

<div align="center"> <img src="https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2023.02.05.png" width = 800 /> </div>


### 2）开发者测逻辑

<div align="center"> <img src="https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2023.02.14.png" width = 700 /> </div>


对于开发者，为了搭建ChatRepo平台，需要完成以下几步：

1. 申请一个Git App，git app只有公开和私有两种选项。由于chatrepo含有chatGPT token，因此不能公开，只能私有申请一个（此处webhook随便填一个）。
https://github.com/settings/apps/new

2. 创建ChatRepo仓库，里面放ChatRepo代码（这个我们已经有了）

3. 在vercel平台，从github导入ChatRepo仓库，后续该平台会自动构建
    https://vercel.com/new

4. 此时，ChatRepo没有任何隐私数据（Git App的密钥和chatGPT token），因此需要在vercel平台的环境变量里加入：

![截屏2023-03-07 20.24.53](https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2020.24.53.png)

![截屏2023-03-07 20.25.13](https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2020.25.13.png)
5. 重启vercel平台上的服务，载入环境变量

6. 在Git App配置页面修改App的权限：
https://github.com/settings/apps/[your app name]/permissions

```
        把这几项设置为可读写：
        Commit statuses
        Contents
        Discussions
        Issues
```

在事件处，勾选以下事件：

![截屏2023-03-07 20.28.55](https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2020.28.55.png)

7. 此时Vercel平台会分配一个Domin，将app的webhook设置为：
        domin+/api/github/webhooks

![截屏2023-03-07 20.36.20](https://raw.githubusercontent.com/muchengl/pic_storage/main/uPic/%E6%88%AA%E5%B1%8F2023-03-07%2020.36.20.png)
应该是类似这样的一个链接：https://chatbot-rosy.vercel.app/api/github/webhooks

8. 安装Git App，选择需要ChatRepo的仓库
https://github.com/settings/apps/[your app name]/installations

9. 在仓库新建一个issue，进行测试。如果一切无误，则可以看到CharRepo上线自动回答
```
        格式：
        /Bot xxxxx
        和chat gpa普通聊天
        /chatrepo xxxxx
        询问charrepo仓库相关问题
```

DocsGPT（可选）：设置 `DOCSGPT_API_URL` 为一个 [DocsGPT](https://github.com/arc53/DocsGPT) 实例的地址（例如 `http://localhost:7091` 或 `https://gptcloud.arc53.com`）后，`/chatrepo` 的问题会发到它的 `POST /api/answer`，由 DocsGPT 在已索引的文档和代码里检索并回答，回答后附上来源。`DOCSGPT_API_KEY` 可选，是 DocsGPT agent 的 API key，用来选择该 agent 的文档源、提示词和模型。DocsGPT 出错时退回到原来的 GitHub 搜索流程。未设置 `DOCSGPT_API_URL` 时行为不变。

DocsGPT (optional): set `DOCSGPT_API_URL` to the base URL of a [DocsGPT](https://github.com/arc53/DocsGPT) instance (for example `http://localhost:7091` or `https://gptcloud.arc53.com`) to answer `/chatrepo` questions through its `POST /api/answer` endpoint, which retrieves from the documents and code indexed there; the answer lists its sources. `DOCSGPT_API_KEY` (optional) is a DocsGPT agent API key and selects that agent's sources, prompt and model. On a DocsGPT error the question falls back to the GitHub search path. Without `DOCSGPT_API_URL`, nothing changes.

新 issue：ChatRepo 的欢迎评论会根据仓库 README 的开头（前 3000 个字符）推荐三个可以直接提问的问题。没有配置 `GPT_KEY`、仓库没有 README 或模型调用出错时，只发原来的欢迎语。

New issues: the welcome comment suggests three ready-to-ask `/chatrepo` questions generated from the start of the repository README (first 3000 characters). Without `GPT_KEY`, without a README, or on a model error, it posts the plain welcome text.

调试：在问题前加 `/debug`（例如 `/chatrepo /debug 如何安装？`），回答末尾会附上一个折叠的调试记录，包含问题、发给模型的提示、GitHub 搜索的 URL 和结果，以及模型的输出。设置环境变量 `CHATREPO_DEBUG=1` 后，每个问题的调试记录都会写到服务端日志。已知的密钥（`GPT_KEY` 等）会被替换掉，不会出现在记录里。

Debugging: start a question with `/debug` (for example `/chatrepo /debug how do I install this?`) to get a collapsed trace under the answer with the question, the prompts sent to the model, the GitHub search URL and results, and the model output. Set `CHATREPO_DEBUG=1` to write the trace of every question to the server log. Known secrets (`GPT_KEY` and the app keys) are masked.

## 3) 开发者模式

开发过程中，不需要每次都进行部署，可以搭建一个本地开发环境：

参考：https://probot.github.io/docs/development/#running-the-app-locally

1.环境初始化

```
npm install
npm start
```

2.根据提示，访问localhost:3000

3.根据指示创建一个新的Git App

4.此时，prebot会创建一个.env文件，在文件中添加：

```
GPT_KEY= [your chatGPT token]
```
不要将此文件上传到git

5.参考第二章，设置app权限，并选择一个repo安装该app





