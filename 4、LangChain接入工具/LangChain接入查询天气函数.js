// 引入 LangChain 相关依赖
import { ChatOpenAI } from '@langchain/openai';
import { tool } from '@langchain/core/tools';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { JsonOutputKeyToolsParser } from '@langchain/core/output_parsers/openai_tools';

/**
 * 查询即时天气函数
 * 使用心知天气 API 查询指定城市的即时天气信息
 *
 * @param {string} loc - 城市名称，用于查询该城市的天气信息
 * @returns {Object} 返回解析后的 JSON 格式对象，包含所有重要的天气信息
 */
const get_weather = tool(
  async (loc) => {
    const url = 'https://api.seniverse.com/v3/weather/now.json';
    const params = new URLSearchParams({
      key: '', // 请在此处填入您的心知天气 API Key
      location: loc,
      language: 'zh-Hans',
      unit: 'c',
    });

    try {
      const response = await fetch(`${url}?${params.toString()}`);
      const data = await response.json();

      // 返回当前天气信息
      return data.results[0].now;
    } catch (error) {
      console.error('查询天气时出错:', error);
      throw new Error(`无法查询 ${loc} 的天气信息: ${error.message}`);
    }
  },
  {
    name: 'get_weather',
    description: '查询即时天气函数，用于获取指定城市的当前天气信息',
  },
);

/**
 * 主函数：演示如何使用 LangChain 调用天气查询工具
 */
async function main() {
  // 初始化聊天模型（使用硅基流动模型）
  // 注意：需要配置正确的 API Key 和 base URL
  const model = new ChatOpenAI({
    modelName: 'Qwen/Qwen3-8B',
    openAIApiKey: '', // 请在此处填入您的 API Key
    configuration: {
      baseURL: 'https://api.siliconflow.cn/v1/',
    },
    temperature: 0.7,
  });

  // 将工具绑定到模型上，使模型能够调用该工具
  const tools = [get_weather];
  const llm_with_tools = model.bindTools(tools);

  // 创建输出解析器，用于解析模型返回的工具调用信息
  // key_name 指定要解析的工具名称
  // first_tool_only 表示只解析第一个工具调用
  const parser = new JsonOutputKeyToolsParser({
    keyName: get_weather.name,
    firstToolOnly: true,
  });

  // 构建 LangChain 调用链：
  // 1. llm_with_tools: 模型根据用户输入决定是否调用工具
  // 2. parser: 解析模型返回的工具调用信息
  const llm_chain = llm_with_tools.pipe(parser);

  // 完整的工具调用链：
  // 模型生成工具调用请求 -> 解析工具调用 -> 执行工具 -> 返回结果
  const get_weather_chain = llm_chain.pipe(get_weather);

  try {
    // 调用链处理用户查询
    const response = await get_weather_chain.invoke('请问上海今天天气如何?');

    console.log('天气查询结果:');
    console.log(JSON.stringify(response, null, 2));
  } catch (error) {
    console.error('执行过程中出错:', error);
  }
}

// 执行主函数
main();
