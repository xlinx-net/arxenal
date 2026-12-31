#pragma once

// How much of its stack something uses: it runs on one of its own that is full of one byte, and what isn't that byte any more was used
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <pthread.h>

inline size_t stack_used(const std::function<void()> &run)
{
    constexpr size_t SIZE = 4 << 20, PAGE = 16384;
    static auto *stack = static_cast<uint8_t *>(aligned_alloc(PAGE, SIZE));
    memset(stack, 0xA5, SIZE);
    pthread_attr_t how;
    pthread_t thread;
    pthread_attr_init(&how);
    if (pthread_attr_setstack(&how, stack, SIZE) || pthread_create(&thread, &how, [](void *what) -> void * { return (*static_cast<const std::function<void()> *>(what))(), nullptr; }, const_cast<std::function<void()> *>(&run))) {
        abort();
    }
    pthread_join(thread, nullptr);
    pthread_attr_destroy(&how);
    size_t free = 0;
    while (free < SIZE && stack[free] == 0xA5) {
        free++;
    }
    return SIZE - free;
}

// Without what a thread that does nothing uses
inline size_t stack_of(const std::function<void()> &run)
{
    static const size_t nothing = stack_used([] {});
    const size_t used = stack_used(run);
    return used > nothing ? used - nothing : 0;
}
