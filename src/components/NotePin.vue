<template>
  <div class="note-pin" :class="[isCustomer ? 'customer' : 'internal', status]">
    <div class="content">
      <span>{{ label }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineOptions({
  name: 'NotePin'
});

const props = defineProps({
  label: {
    type: [String, Number],
    required: true
  },
  status: {
    type: String,
    default: 'confirmed'
  },
  isCustomer: {
    type: Boolean,
    default: true
  }
});
</script>

<style scoped lang="scss">
  .note-pin {
    width: 32px;
    height: 32px;
    background-color: #ffffff;
    position: absolute;
    border-radius: 50% 50% 50% 2px;
    opacity: 80%;
    box-shadow: 4px 1px 3px -1px rgb(57 57 57);
    -webkit-box-shadow: 4px 1px 3px -1px rgb(57 57 57);
    -moz-box-shadow: 4px 1px 3px -1px rgb(57 57 57);

    &.customer {
      .content {
        background: linear-gradient(117deg, #1D4357 16.67%, #008674 100%);
      }
    }

    .content {
      width: 24px;
      height: 24px;
      background-color: #1a1a1a;
      color: #ffffff;
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      border-radius: 50%;
      span {
        font-size: 12px;
        line-height: 24px;
        text-align: center;
        font-weight: bold;
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
      }
    }

    &:hover {
      cursor: pointer;
      transition: all ease-in-out 0.125s;
      opacity: 100%;
    }

    &.pending {
      background-color: #E6A23C;
    }
  }
</style>