// 引入必要的依赖库
import { tool } from '@langchain/core/tools';
import fs from 'fs';
import { parse } from 'csv-parse/sync';

/**
 * LangChain 工具调用示例
 * 本示例展示如何使用 LangChain 工具来处理 CSV 数据分析
 * 使用纯 JavaScript 实现，无需 Python 环境
 */

// 读取 CSV 文件内容
const csvContent = fs.readFileSync('global_cities_data.csv', 'utf-8');

// 解析 CSV 数据为对象数组
const records = parse(csvContent, {
  columns: true,
  skip_empty_lines: true,
});

/**
 * 创建数据分析工具
 * 这个工具可以对 CSV 数据执行各种分析操作
 * 接受 JSON 字符串作为参数，包含 operation 和 column 字段
 */
const dataAnalysisTool = tool(
  async (input) => {
    // 解析输入的 JSON 字符串
    let params;
    try {
      params = typeof input === 'string' ? JSON.parse(input) : input;
    } catch (e) {
      // 如果不是 JSON 格式，尝试直接使用输入作为列名
      params = { operation: 'mean', column: input };
    }

    const { operation, column } = params;
    try {
      // 将字符串类型的数值转换为数字
      const numericRecords = records.map((r) => {
        const record = { ...r };
        // 尝试将所有看起来像数字的字段转换为数字
        Object.keys(record).forEach((key) => {
          const numValue = parseFloat(record[key]);
          if (!isNaN(numValue) && record[key] !== '') {
            record[key] = numValue;
          }
        });
        return record;
      });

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
          // 计算指定列的最大值并返回对应记录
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
          return `最大值: ${maxItem.value}, 对应记录: ${JSON.stringify(maxItem.record)}`;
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
          return `最小值: ${minItem.value}, 对应记录: ${JSON.stringify(minItem.record)}`;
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
      '对 CSV 数据执行统计分析操作。支持的操作: mean(平均值), max(最大值), min(最小值)。参数应为 JSON 格式: {"operation": "mean", "column": "GDP_Billion_USD"}',
  },
);

/**
 * 计算 GDP 均值的示例
 * 使用 LangChain 工具来执行数据分析
 */
async function calculateGDPMean() {
  try {
    // 使用工具计算 GDP 均值
    // 传入 JSON 字符串格式的参数
    const res = await dataAnalysisTool.invoke(
      JSON.stringify({
        operation: 'mean',
        column: 'GDP_Billion_USD',
      }),
    );
    console.log('使用 LangChain 工具计算结果:');
    console.log(res);

    // 也可以直接使用 JavaScript 计算（作为对比）
    console.log('\n直接使用 JavaScript 计算:');
    const numericGDPs = records
      .map((r) => parseFloat(r.GDP_Billion_USD))
      .filter((val) => !isNaN(val));

    if (numericGDPs.length > 0) {
      const mean = numericGDPs.reduce((sum, val) => sum + val, 0) / numericGDPs.length;
      console.log('GDP 均值:', mean.toFixed(2));
    } else {
      console.log('未找到有效的 GDP 数据');
    }
  } catch (error) {
    console.error('执行过程中出错:', error);
  }
}

// 执行计算
calculateGDPMean();
