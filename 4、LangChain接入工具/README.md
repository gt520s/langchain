# LangChain JavaScript 示例

本目录包含从 Python 版本转换而来的 LangChain JavaScript 示例代码。

## 文件说明

1. **LangChain 工具调用.js** - 演示如何使用 PythonAstREPLTool 执行 Python 代码处理 CSV 数据
2. **LangChain 接入查询天气函数.js** - 演示如何创建自定义工具并将其绑定到 LangChain 模型上
3. **LangChain 工作流绑定工具.js** - 演示如何将提示词模板、模型和工具组合成完整的工作流

## 安装依赖

```bash
npm install
```

## 使用说明

### 前置要求

1. **Node.js**: 确保已安装 Node.js 18.0.0 或更高版本
2. **Python 环境**（可选）: 如果使用 `PythonAstREPLTool`，需要确保系统已安装 Python 3
   ```bash
   which python3  # 检查 Python 是否已安装
   ```
3. **API Key**: 在相应文件中填入您的 API Key
   - 硅基流动 API Key（用于模型调用）
   - 心知天气 API Key（用于天气查询功能）

### 运行示例

由于使用了 ES6 模块语法，需要使用 Node.js 的 `--experimental-modules` 标志，或者确保 `package.json` 中设置了 `"type": "module"`（已配置）。

```bash
# 运行工具调用示例
node LangChain工具调用.js

# 运行天气查询示例
node LangChain接入查询天气函数.js

# 运行工作流绑定工具示例
node LangChain工作流绑定工具.js
```

## 注意事项

1. **PythonAstREPLTool**: 这个工具需要在 Node.js 环境中能够访问 Python 3。如果无法使用，代码中提供了纯 JavaScript 的替代实现。

2. **API 配置**:

   - 所有示例都需要配置相应的 API Key
   - 天气查询功能需要有效的心知天气 API Key
   - 模型调用需要有效的硅基流动 API Key

3. **CSV 文件**: 确保 `global_cities_data.csv` 文件在当前目录下，否则需要修改文件路径。

## 主要依赖说明

- `@langchain/openai`: LangChain 的 OpenAI 兼容接口
- `@langchain/core`: LangChain 核心功能（工具、提示词模板等）
- `@langchain/community`: 社区贡献的工具和集成
- `csv-parse`: CSV 文件解析库

## 与 Python 版本的主要区别

1. 使用 ES6 模块语法 (`import/export`)
2. 使用 `fetch` API 替代 `requests` 库
3. 使用 `csv-parse` 替代 `pandas`
4. 链式调用使用 `.pipe()` 方法而非 `|` 操作符
5. 异步操作使用 `async/await` 语法
