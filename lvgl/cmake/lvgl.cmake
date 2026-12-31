# LVGL as a target called lvgl, for the tests and the desktop program. An app brings its own.
#   -DLVGL=/some/path       uses a copy that is there. Otherwise it is fetched from GitHub.
#   arxenal_add_lvgl(<directory of an lv_conf.h>)
set(LVGL "" CACHE PATH "A copy of LVGL. Empty: fetched")
set(ARXENAL_LVGL_VERSION 9.5.0)
set(ARXENAL_LVGL_COMMIT 85aa60d18b3d5e5588d7b247abf90198f07c8a63)      # The tag v9.5.0

if(LVGL)
    set(ARXENAL_LVGL_DIR "${LVGL}")
else()
    include(FetchContent)
    # SOURCE_SUBDIR has no CMakeLists.txt, so that LVGL's own isn't used: it would build more than this
    FetchContent_Declare(lvgl_source URL "https://github.com/lvgl/lvgl/archive/${ARXENAL_LVGL_COMMIT}.tar.gz" DOWNLOAD_EXTRACT_TIMESTAMP ON SOURCE_SUBDIR src)
    FetchContent_MakeAvailable(lvgl_source)
    set(ARXENAL_LVGL_DIR "${lvgl_source_SOURCE_DIR}")
endif()
if(NOT EXISTS "${ARXENAL_LVGL_DIR}/lv_version.h")
    message(FATAL_ERROR "There is no LVGL in ${ARXENAL_LVGL_DIR}")
endif()
file(STRINGS "${ARXENAL_LVGL_DIR}/lv_version.h" version REGEX "define LVGL_VERSION_(MAJOR|MINOR|PATCH)")
string(REGEX REPLACE "[^0-9]*([0-9]+)[^0-9]+([0-9]+)[^0-9]+([0-9]+).*" "\\1.\\2.\\3" version "${version}")
if(NOT version VERSION_EQUAL ARXENAL_LVGL_VERSION)
    message(WARNING "The kit is tested with LVGL ${ARXENAL_LVGL_VERSION}. This is ${version}, and pictures may differ")
endif()

function(arxenal_add_lvgl configuration)
    file(GLOB_RECURSE sources "${ARXENAL_LVGL_DIR}/src/*.c")
    add_library(lvgl STATIC ${sources})
    target_include_directories(lvgl PUBLIC "${ARXENAL_LVGL_DIR}" "${configuration}")
    target_compile_definitions(lvgl PUBLIC LV_CONF_INCLUDE_SIMPLE)
endfunction()
