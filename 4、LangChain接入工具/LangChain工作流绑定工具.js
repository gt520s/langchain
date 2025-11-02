// 引入必要的依赖库
import { ChatOpenAI } from '@langchain/openai';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { tool } from '@langchain/core/tools';
import { JsonOutputKeyToolsParser } from '@langchain/core/output_parsers/openai_tools';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

/**
 * LangChain 工作流绑定工具示例
 * 本示例展示如何将提示词模板、大模型和工具组合成一个完整的工作流
 * 使用自定义工具来分析 CSV 数据
 */

// 读取 CSV 文件
const csvContent = fs.readFileSync('global_cities_data.csv', 'utf-8');

// 解析 CSV 数据为对象数组
const records = parse(csvContent, {
  columns: true,
  skip_empty_lines: true,
});

/**
 * 创建数据分析工具
 * 这个工具可以对 CSV 数据执行各种分析操作
 * 替代 PythonAstREPLTool，使用纯 JavaScript 实现
 * 接受 JSON 字符串作为参数
 */
const dataAnalysisTool = tool(
  async (input) => {
    // 解析输入的 JSON 字符串
    let params;
    try {
      params = typeof input === 'string' ? JSON.parse(input) : input;
    } catch (e) {
      // 如果解析失败，返回错误信息
      return `参数格式错误，请使用 JSON 格式: {"operation": "mean", "column": "GDP_Billion_USD"}`;
    }

    const { operation, column, filterColumn, filterValue } = params;
    try {
      // 将字符串类型的数值转换为数字
      let numericRecords = records.map((r) => {
        const record = { ...r };
        Object.keys(record).forEach((key) => {
          const numValue = parseFloat(record[key]);
          if (!isNaN(numValue) && record[key] !== '') {
            record[key] = numValue;
          }
        });
        return record;
      });

      // 如果有过滤条件，先过滤数据
      if (filterColumn && filterValue !== undefined) {
        numericRecords = numericRecords.filter((r) => {
          const val = r[filterColumn];
          return val === filterValue || val?.toString() === filterValue?.toString();
        });
      }

      switch (operation) {
        case 'mean': {
          // 计算指定列的平均值
          const values = numericRecords
            .map((r) => parseFloat(r[column]))
            .filter((val) => !isNaN(val));
          if (values.length === 0) {
            return `未找到有效的 ${column} 数据`;
          }
          const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
          return `平均值: ${mean.toFixed(2)}`;
        }
        case 'max': {
          // 计算指定列的最大值并返回完整记录
          const validRecords = numericRecords
            .map((r) => ({
              value: parseFloat(r[column]),
              record: r,
            }))
            .filter((item) => !isNaN(item.value));
          if (validRecords.length === 0) {
            return `未找到有效的 ${column} 数据`;
          }
          const maxItem = validRecords.reduce((max, item) => (item.value > max.value ? item : max));
          // 返回最大值和对应的国家/城市信息
          const country = maxItem.record.Country || maxItem.record.country || 'Unknown';
          return `最大值: ${maxItem.value}, 对应国家/城市: ${country}`;
        }
        case 'min': {
          // 计算指定列的最小值
          const validRecords = numericRecords
            .map((r) => ({
              value: parseFloat(r[column]),
              record: r,
            }))
            .filter((item) => !isNaN(item.value));
          if (validRecords.length === 0) {
            return `未找到有效的 ${column} 数据`;
          }
          const minItem = validRecords.reduce((min, item) => (item.value < min.value ? item : min));
          const country = minItem.record.Country || minItem.record.country || 'Unknown';
          return `最小值: ${minItem.value}, 对应国家/城市: ${country}`;
        }
        case 'count': {
          // 统计数据条数
          return `数据总条数: ${numericRecords.length}`;
        }
        case 'sum': {
          // 计算指定列的总和
          const values = numericRecords
            .map((r) => parseFloat(r[column]))
            .filter((val) => !isNaN(val));
          if (values.length === 0) {
            return `未找到有效的 ${column} 数据`;
          }
          const sum = values.reduce((sum, val) => sum + val, 0);
          return `总和: ${sum.toFixed(2)}`;
        }
        default:
          return `不支持的操作: ${operation}`;
      }
    } catch (error) {
      return `执行操作时出错: ${error.message}`;
    }
  },
  {
    name: 'data_analysis',
    description:
      '对 CSV 数据执行统计分析操作。支持的操作: mean(平均值), max(最大值), min(最小值), sum(总和), count(计数)。需要提供操作类型和列名。可选参数: filterColumn(过滤列名), filterValue(过滤值)。',
  },
);

/**
 * 初始化聊天模型
 * 使用硅基流动提供的 Qwen 模型
 */
const model = new ChatOpenAI({
  modelName: 'Qwen/Qwen3-8B',
  openAIApiKey: '', // 请在此处填入您的 API Key
  configuration: {
    baseURL: 'https://api.siliconflow.cn/v1/',
  },
  temperature: 0.7,
});

/**
 * 创建系统提示词模板
 * 指导模型如何使用数据分析工具来分析和回答用户问题
 */
const systemPrompt = `
你可以使用数据分析工具来分析 CSV 数据。工具支持以下操作：
- mean: 计算指定列的平均值
- max: 查找指定列的最大值并返回对应记录
- min: 查找指定列的最小值并返回对应记录
- sum: 计算指定列的总和
- count: 统计数据条数

请根据用户提出的问题，使用合适的工具操作来回答。工具参数包括：
- operation: 操作类型 (mean/max/min/sum/count)
- column: 要分析的列名
- filterColumn (可选): 用于过滤的列名
- filterValue (可选): 过滤值

例如：计算 GDP_Billion_USD 的最大值并找出对应国家，应该使用 operation="max", column="GDP_Billion_USD"
`;

// 创建聊天提示词模板
// 包含系统提示和用户问题占位符
const prompt = ChatPromptTemplate.fromMessages([
  ['system', systemPrompt],
  ['user', '{question}'],
]);

/**
 * 创建输出解析器
 * 用于解析模型返回的工具调用信息
 */
const parser = new JsonOutputKeyToolsParser({
  keyName: dataAnalysisTool.name, // 指定要解析的工具名称
  firstToolOnly: true, // 只解析第一个工具调用
});

// 将工具绑定到模型上
// 这样模型就可以决定何时以及如何调用工具
const llm_with_tools = model.bindTools([dataAnalysisTool]);

/**
 * 构建完整的工作流链：
 * 1. prompt: 格式化提示词（包含系统提示和用户问题）
 * 2. llm_with_tools: 模型根据问题决定是否调用工具以及如何调用
 * 3. parser: 解析模型返回的工具调用信息
 * 4. dataAnalysisTool: 执行数据分析工具
 *
 * 使用 pipe() 方法将各个组件串联起来，形成数据流
 */
const llm_chain = prompt.pipe(llm_with_tools).pipe(parser).pipe(dataAnalysisTool);

/**
 * 主函数：执行数据查询工作流
 */
async function main() {
  try {
    // 调用链处理用户问题
    // 模型会分析问题，生成相应的 Python 代码，然后执行代码并返回结果
    const response = await llm_chain.invoke({
      question: "我有一张表，名为'df'，请帮我计算GDP_Billion_USD的最大值是多少，并输出对应的国家。",
    });

    console.log('查询结果:');
    console.log(response);
  } catch (error) {
    console.error('执行过程中出错:', error);

    // 如果 Python 工具不可用，提供纯 JavaScript 替代方案
    console.log('\n使用 JavaScript 替代方案:');
    const numericGDPs = records
      .map((r) => ({
        country: r.Country || r.country || 'Unknown',
        gdp: parseFloat(r.GDP_Billion_USD || r.gdp_billion_usd || 0),
      }))
      .filter((item) => !isNaN(item.gdp));

    if (numericGDPs.length > 0) {
      const maxItem = numericGDPs.reduce((max, item) => (item.gdp > max.gdp ? item : max));
      console.log(`GDP 最大值: ${maxItem.gdp}`);
      console.log(`对应国家: ${maxItem.country}`);
    } else {
      console.log('未找到有效的 GDP 数据');
    }
  }
}

// 执行主函数
main();
