<script setup>
defineProps(["kind"]);
</script>
<template>
  <svg
    viewBox="0 0 240 142"
    aria-hidden="true"
    preserveAspectRatio="xMidYMid slice"
  >
    <rect
      width="240"
      height="142"
      :fill="['#97e0ea', '#fcd791', '#263968'][kind % 3]"
    />
    <circle cx="175" cy="45" r="33" fill="#fff2bc" opacity=".86" />
    <path
      fill="#fff9df"
      opacity=".8"
      d="M5 40q30 1 36 -10q12 -13 21 0q9 -4 15 4l43 6zM127 65l38 -6q11 -9 23 0l43 6z"
    />
    <path
      d="M0 91l41 -26 15 11 59 -57 67 64 31 -29 35 34v62H0Z"
      :fill="['#5197ae', '#b77062', '#626ca5'][kind % 3]"
    />
    <path fill="#fff4d3" d="M81 52l34 -33 35 34 -31 -15 -9 12 -5 -10z" />
    <path fill="#28877f" d="M-4 68l82 30 101 -16 62 -16v90H0Z" />
    <path fill="#58bccc" d="M102 92l54 -4 -22 12 70 44H12l102 -37 -37 -6z" />
    <path d="M0 81l44 17 38 46H0ZM240 66L139 146h101Z" fill="#164063" />
    <g v-if="kind % 3 === 1" transform="translate(120 92) rotate(12)">
      <path
        d="M-35 0Q-33 -33 0 -55Q33 -33 35 0A35 32 0 1 1 -35 0"
        fill="#fff9dd"
        stroke="#884a3a"
        stroke-width="4"
      />
      <path
        d="M-33 -6l17 -11 8 17 -26 9zM13 -40l6 23 -15 4 -6 -32zM11 12l19 -4 -6 17 -11 3z"
        fill="#3ba493"
      />
    </g>
    <g
      v-if="kind % 3 === 2"
      stroke="#362d57"
      stroke-width="4"
      transform="translate(120 87) rotate(-8)"
    >
      <path d="M0 36l-62 -12v-61l62 12 62 -12v61z" fill="#d78549" />
      <path
        d="M0 31q-24 -19 -54 -14v-62q30 -6 54 12q24 -18 54 -12V17Q24 12 0 31Z"
        fill="#fff0bc"
      />
      <path d="M0 30v-63M11 -11l30 -8M11 0l30 -8M11 11l30 -8" fill="none" />
      <path
        d="M-24 -29l4 15 13 5 -13 4 -4 15 -5 -15 -14 -4 14 -5z"
        fill="#d47945"
        stroke="none"
      />
    </g>
    <path
      d="M14 14l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2zM214 38l3 -10 10 -3 -10 -3 -3 -10 -3 10 -10 3 10 3Z"
      fill="#fffceb"
    />
  </svg>
</template>
