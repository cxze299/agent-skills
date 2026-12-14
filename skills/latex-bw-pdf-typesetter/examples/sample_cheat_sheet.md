# LaTeX 黑白学术排版示例（V1.0）

> **示例说明**：本示例演示 `latex-bw-pdf-typesetter` 的四大核心排版能力：KaTeX 单行公式、booktabs 三线表、双栏卡片网格（`.grid-2`）以及黑白矢量 SVG 配图（`.fig-row`）。

## 1. 核心公式与三线表

* **状态转移矩阵**：连续系统 $\Phi(t) = e^{At} = \mathcal{L}^{-1}\{(sI - A)^{-1}\}$，完全响应为：
  $$x(t) = e^{At}x(0) + \int_0^t e^{A(t-\tau)}Bu(\tau)\,d\tau$$

| <span class="nowrap">校正方式</span> | 设计传递函数 | 核心作用与频域特征 |
| :--- | :--- | :--- |
| <span class="nowrap">**串联超前**</span> | $G_c(s) = \frac{1 + aTs}{1 + Ts}$（$a > 1$） | 中频提供正相移，增大相角裕度 $\gamma$、右移 $\omega_c$ 加快响应 |
| <span class="nowrap">**串联滞后**</span> | $G_c(s) = \frac{1 + bTs}{1 + Ts}$（$0 < b < 1$） | 中高频衰减拉低 $\omega_c$，借低频高相角保稳并提升稳态精度 |

---

## 2. 双栏速记卡片与矢量图块

<div class="grid-2">
  <div class="card">
    <div class="card-hd">卡片一：稳定性充要条件</div>
    <ul class="card-list">
      <li>① <b>连续 LTI 系统</b>：闭环极点全位于开左半平面 $\text{Re}(s_i) < 0$。</li>
      <li>② <b>离散 LTI 系统</b>：闭环极点全位于单位圆内 $|z_i| < 1$。</li>
    </ul>
  </div>
  <div class="card">
    <div class="card-hd">卡片二：Bode 三频段口诀</div>
    <ul class="card-list">
      <li>① <b>低频段</b>：增益高、斜率陡（$-20\nu\text{ dB/dec}$），决定稳态精度。</li>
      <li>② <b>中频段</b>：宽 $-20\text{ dB/dec}$ 穿 $0\text{ dB}$，决定快速性与稳定裕度。</li>
    </ul>
  </div>
</div>

<!--FIG_START-->
<div class="fig-row">
  <div class="fig-card">
    <svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
      <line x1="20" y1="60" x2="295" y2="60" stroke="#000" stroke-width="1"/>
      <line x1="160" y1="110" x2="160" y2="12" stroke="#000" stroke-width="1"/>
      <rect x="25" y="15" width="135" height="90" fill="#eee" stroke="none"/>
      <text x="55" y="64" font-size="10" font-family="SimSun,serif" font-weight="bold">Re(s) &lt; 0 稳定区</text>
      <text x="275" y="74" font-size="9" font-family="Georgia,serif">σ</text>
      <text x="166" y="20" font-size="9" font-family="Georgia,serif">jω</text>
    </svg>
    <div class="fig-cap">图 1.1　连续系统 s 平面左半稳定区</div>
  </div>
  <div class="fig-card">
    <svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
      <line x1="20" y1="60" x2="295" y2="60" stroke="#000" stroke-width="1"/>
      <line x1="160" y1="110" x2="160" y2="12" stroke="#000" stroke-width="1"/>
      <circle cx="160" cy="60" r="42" fill="#eee" stroke="#000" stroke-width="1.3"/>
      <text x="135" y="64" font-size="9.5" font-family="Georgia,serif">|z| &lt; 1</text>
      <text x="275" y="74" font-size="9" font-family="Georgia,serif">Re</text>
      <text x="166" y="20" font-size="9" font-family="Georgia,serif">Im</text>
    </svg>
    <div class="fig-cap">图 1.2　离散系统 z 平面单位圆稳定区</div>
  </div>
</div>
<!--FIG_END-->
