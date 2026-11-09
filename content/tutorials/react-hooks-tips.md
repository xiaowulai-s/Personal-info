---
title: "React Hooks 实战经验总结"
date: 2026-11-06
draft: false
tags: ["React", "Hooks", "经验"]
categories: ["框架教程", "前端开发"]
description: "分享我在使用 React Hooks 过程中积累的经验、遇到的问题和解决方案"
---

# 🎓 React Hooks 实战经验总结

## 📝 前言

在使用 React Hooks 超过一年的时间里，我遇到了很多坑，也学到了很多最佳实践。今天来总结一下！

## 💡 核心经验

### 1. 自定义 Hook 的设计原则

#### ✅ 好的做法
```javascript
// useLocalStorage.ts
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialValue;
  });
  
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  
  return [value, setValue];
}
```

#### ❌ 避免的做法
```javascript
// 不要在组件内部定义复杂逻辑的 Hook
function Component() {
  // 错误：在条件中调用 Hook
  if (condition) {
    useCustomHook();
  }
}
```

### 2. useEffect 性能优化

#### 常见陷阱
```javascript
// ❌ 可能导致无限循环
useEffect(() => {
  fetchData();
}, []); // 缺少依赖项

// ❌ 空依赖导致闭包问题
const count = 0;
useEffect(() => {
  console.log(count); // 始终是 0
}, []);
```

#### 正确写法
```javascript
// ✅ 明确依赖项
useEffect(() => {
  document.title = `计数：${count}`;
}, [count]);

// ✅ 使用函数式更新
setCount(prev => prev + 1);
```

### 3. useCallback vs useMemo

```javascript
import { useCallback, useMemo } from 'react';

function MyComponent({ data }) {
  // ✅ 记住计算结果
  const sortedData = useMemo(() => {
    return data.sort((a, b) => a.id - b.id);
  }, [data]);
  
  // ✅ 记住回调函数引用
  const handleClick = useCallback(() => {
    handleSave(sortedData);
  }, [sortedData, handleSave]);
  
  return <button onClick={handleClick}>保存</button>;
}
```

## 🔧 常用工具 Hook

### useDebounce - 防抖 Hook

```javascript
export function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => clearTimeout(handler);
  }, [value, delay]);
  
  return debouncedValue;
}
```

### useFetch - 数据请求 Hook

```javascript
function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const controller = new AbortController();
    
    fetch(url, { signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        if (err.name !== 'AbortError') {
          setError(err);
          setLoading(false);
        }
      });
    
    return () => controller.abort();
  }, [url]);
  
  return { data, loading, error };
}
```

## ⚠️ 常见误区

### 误区 1: Hook 可以放在条件判断中

```javascript
// ❌ 错误！Hook 必须在顶层调用
function Component(props) {
  if (props.enabled) {
    useMyHook(); // 可能在不同渲染次数被跳过
  }
}
```

### 误区 2: 所有状态都用 useState

```javascript
// ❌ 不需要持久化的状态用 useRef
function MyComponent() {
  const intervalRef = useRef();
  
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      // 不触发重新渲染
    }, 1000);
  }, []);
}
```

## 🎯 最佳实践清单

✅ 使用 ESLint 插件检查 Hook 调用  
✅ 将相关逻辑封装成自定义 Hook  
✅ 遵循单一职责原则设计 Hook  
✅ 妥善处理副作用清理  
✅ 使用 TypeScript 增强类型安全  
✅ 编写 Hook 的单元测试  

## 📚 推荐阅读

- [React Hooks 官方文档](https://react.dev/reference/react)
- [Hooks 进阶技巧](https://overreacted.io/)
- [UseHooks - 优秀 Hook 库](https://usehooks.com/)

## 💬 你的问题？

如果你有任何关于 React Hooks 的问题，欢迎在评论区留言讨论！👇

---

**标签**：[React](/tags/react) | [Hooks](/tags/hooks) | [经验](/tags/experience)

**分类**：[框架教程](/categories/frameworks) > [前端开发](/categories/frontend-dev)
