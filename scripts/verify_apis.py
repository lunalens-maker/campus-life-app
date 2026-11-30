#!/usr/bin/env python3
"""
校园助手 · 真实平台接口探路与验证脚本
用途：使用 Reqable / Charles 抓包拿到真实 URL 与请求头后，填入下方配置，
运行 `python scripts/verify_apis.py` 即可快速验证三个平台的接口是否跑通。
仅使用 Python 3 标准库（urllib / json），无需额外安装第三方依赖。
"""

import json
import urllib.request
import urllib.error
from typing import Any, Dict

CONFIG = {
    "izhgx": {
        "enabled": False,
        "login_url": "https://你的i智慧工院域名/api/auth/login",
        "schedule_url": "https://你的i智慧工院域名/api/jw/schedule",
        "student_id": "",
        "password": "",
        "captcha": "",
    },
    "wanmei": {
        "enabled": False,
        "electricity_url": "https://你的完美校园抓包电费查询URL",
        "headers": {
            "User-Agent": "Mozilla/5.0",
            # "Authorization": "Bearer 你的抓包Token",
        },
    },
    "zhuli": {
        "enabled": False,
        "login_url": "https://你的住理生活抓包登录URL",
        "account": "",
        "password": "",
    },
}


def post_json(url: str, payload: Dict[str, Any], headers: Dict[str, str] | None = None) -> Any:
    data = json.dumps(payload).encode("utf-8")
    req_headers = {"Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_json(url: str, headers: Dict[str, str] | None = None) -> Any:
    req = urllib.request.Request(url, headers=headers or {}, method="GET")
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    print("=== 校园助手 · 真实接口验证脚本 ===")

    if CONFIG["izhgx"]["enabled"]:
        try:
            res = post_json(
                CONFIG["izhgx"]["login_url"],
                {
                    "username": CONFIG["izhgx"]["student_id"],
                    "password": CONFIG["izhgx"]["password"],
                    "captcha": CONFIG["izhgx"]["captcha"],
                },
            )
            print("[i智慧工院] 登录响应:", res)
        except Exception as e:
            print("[i智慧工院] 请求失败:", e)
    else:
        print("[i智慧工院] 未启用（填入抓包 URL 后将 enabled 改为 True）")

    if CONFIG["wanmei"]["enabled"]:
        try:
            res = get_json(CONFIG["wanmei"]["electricity_url"], CONFIG["wanmei"]["headers"])
            print("[完美校园] 电费响应:", res)
        except Exception as e:
            print("[完美校园] 请求失败:", e)
    else:
        print("[完美校园] 未启用（填入抓包 URL 后将 enabled 改为 True）")

    if CONFIG["zhuli"]["enabled"]:
        try:
            res = post_json(
                CONFIG["zhuli"]["login_url"],
                {
                    "account": CONFIG["zhuli"]["account"],
                    "password": CONFIG["zhuli"]["password"],
                },
            )
            print("[住理生活] 登录响应:", res)
        except Exception as e:
            print("[住理生活] 请求失败:", e)
    else:
        print("[住理生活] 未启用（填入抓包 URL 后将 enabled 改为 True）")


if __name__ == "__main__":
    main()
