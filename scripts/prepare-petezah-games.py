#!/usr/bin/env python3
"""Fetch the pinned PeteZah Games-lib builds used by Cryalune's Games catalog."""

import base64
import gzip
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

SOURCE = "https://github.com/PeteZah-Games/Games-lib.git"
REVISION = "1534c55d4771fa93742120c8c0ef29d2ee48f089"
GAMES = (
    "animal-arena",
    "asmallworldcup",
    "astray",
    "ball-dodge",
    "bounceback",
    "chicken-merge-2",
    "core-ball",
    "flappy-bird",
    "google-snake",
    "hextris",
    "papery-planes",
    "shadow-trick",
    "slope",
    "spacehuggers",
    "super-fowlst-2",
    "tetris",
    "tightrope-theatre",
    "tunnelrush",
    "yokai-dungeon",
    "zooplop",
)

# Compressed entry pages with the Cryalune integration changes.
ENTRY_PAGES = {
    "asmallworldcup": (
        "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"
        "hy+tHwQoNTaUgw7xbyAoR1fVEgAA"
    ),
    "astray": (
        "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"
    ),
    "bounceback": (
        "H4sIAAAAAAACA4VUXW/rNgx9969gMQxtgeare1qSBnDSpM3WpkWcoMijbNO2FlkyJDmZN2y/fZTs23a7226B1JZ0"
        "eMTDQ3p6karENhVCYUsxC6YXvV4A9DdXtUwQ5iw5wp8QQqxUiZrJHLTKaxT8iJApDT9Fox+OPmKhqkbzvLBwtbiG"
        "2+HoR1hRwBFWSicYeMyu4AYqYtCsBHrNNCIYldkz0ziBRtWQMAkaU26s5nFtEbgFJtMB3VWqlGeNJ6LNWqaowRYI"
        "FnVpQGV+8bDZwwNKylXAax0LnsATT1AaBEZ3ux1TYApxS+RCVi6LqMuC0iVmZrmSE0BO5xpOqA2t4fbLJR3jDSjt"
        "Wa6YdclrUJULvKaMGxDMfsT2/70AHzpT4NJzF4rcsAUxksgzFwJihNpgVosbz0FoeFvvHl/2Owg3B3gLt9twsztM"
        "CG0LRad4wpaLl5XgRE3CyArbUP6e4nm5XTxSTDhfP613B5IBq/Vus4wiWL1sye7XcLtbL/ZP4RZe99vXl2jZB4jQ"
        "JYae4X/KnHmrqJIpWsaF6UPQ681c0Ed7vRWUoeAZQo7WeONTdZY30Ll7aUCSCvJXKV9Ieun3uyLO4QX2sIEFLOk9"
        "pOfP7UHYtmPbfA+sbFOdN1834lsY3cMdPKtTi3lWVGHaCHnZNjMJOtJ6V2h19jtRxRKHuGemaDkeubTGv/XgQAK8"
        "V0fEitRLbIBlzn8vjePFZ6CSlxYsoxFKWclyhHPBhVuYgsu830F31HrUtPQbDUFQNaiU3VFEEwFGqLPxZfOXuC0y"
        "pOT4DjugIIybXV260XWzRZ0XQ0Xq6uodNxc1fprwVKHjJVe/JPgORGpL11g5FZcsoSEUigplKqQu07V0M0po8jsI"
        "pt0npUCWzjyBsx8elMqJ2LIcrnL63//FXIMPCNoesdwKnH36AE0H7VYwNbZxz1ilTfB7ENNZrt24jr8bDoeTgNzU"
        "GSkeFzxNUU6CkumcyzEd/RGQ+BMzFHbmqS3Go+Hw+0lQoPtidQvupPY0ug8L+TDuleq3XqK5qXqY5mi+RlT8V3Td"
        "mboLpoMuvW/JJGRbk6kTQo82NeDpXTKaTQft8u/7t+DJ707c8JgLbptO5Ge8oWQrC0Ynd5fOoaUk9Ug3XxKqPfxP"
        "1D3Gdf4t6D/PB52Agbf6LxznrPlNBgAA"
    ),
    "core-ball": (
        "H4sIAAAAAAACA32TQW7cMAxF93MKRqsUiGN0V7SWgSRts2xRFCi6pGXGViJLhsSZ8VykR+mBepJKsjPxJEE2lkg9"
        "flI0VZ19/nbz8/f3L9DzYOpNlRYwaDspyIp6A1D1hG3axO1ZUcCtc50hYOzgvIvfy/vwDoqi3mxmZiBGUD36QCzF"
        "lu+KDwLKRYA1G6pvnCe4RmOqcnasIi0OJMVO0350ngUoZ5lsVNrrlnvZ0k4rKrJxoa1mjaYICg3J9xcDTnrYDkd7"
        "G8hnA5toW/dUh9H2ATwZKQIfDIWeKObqPd0tnksVwoJX5WMHqsa1h0VBod1hgAxL0eowGjx8BOssfRKg26SDHYm6"
        "Kmd0iWv1Lp821Om5wdkdSLF2FpTBEKRQ8cqx9sZNRyRBIx6J3DixbmU6XcEp0cI2W2ZnV0qrOnjiKy/qf3/+VmX0"
        "vWAe09HE6S4nyHNzxbvxNF0uPd+b7ddfSem03GfID4rT8yp1rFuPb9cTY+eevuhxCt9PV967fU6xxlYSVVBejwx8"
        "GGluQHmP8Udmr4DglRTatjTFF5B18sEcm8dmnpY4Pvlp/QeIY3NWawMAAA=="
    ),
    "flappy-bird": (
        "H4sIAAAAAAACA7VWS4/bNhC+76+Y1akF9NgiKFCklg9t0xwToLn0FIykMUWbIhWSsleL/vgOpZVL7drG5lDAD474"
        "zTdvUpv7Pz79/uXvzx+g9Z3a3m3CHyjUokxIJ9s7ANi0hM20CsJ9lsFHY4Qi8CjgB8G/+d79CFm2vbtbUF56Rds/"
        "Ffb9CL9J28A/8O7QPmyKeWfBdeSRTfs+o2+DPJZJbbQn7TM/9pTAs1Qmnh59EXz7FeoWrSNfDn6X/ZJAsebS2FGZ"
        "4OBbYyP9D3Vrnl3IhfTtUOXSXFFuyNVW9l4aHTH0CkfYKRMCqjigHBAsdXggMDvoTT8otCCYgVG4oKAapPIg9ZTf"
        "onau2Lsrdg80noxtXGR0ZgpE6bxMn9fmv8dhmQb26efnlG2E77t079I9HnEOJt1/G8iO6Rx8qqmip7SyknYH1HKW"
        "q9T0pFNnBlvTtJ6XV/w9Sjr1xvrI35NsfFs2dJQ1ZZOQcuzSS1SZq1FR+VP+kEKHj7IbuvjR4MhOMlb86CE2GTru"
        "EzsDHy32beg6NzVb7FFv2V3rxzIx4v3UYpFXURu+CmWleLPy+H9Ufu33uudPVDnp6baO7FDESuh4NlzBRe6qvNfi"
        "tnbg/xqqucqWWWUrLsNffuS5dy2xjbgGSuoDtJZ2PMAcqCV2IudVwolSZeKC2qSVXFPpUOobGpvifAhNYmWa8UzV"
        "yCPIpkxCCUIYTEX2bOklgktMy9H2GuEOI+dCcRo5l5qz66l5gY3hOzWiJXyNiEE1SY5WXODdFIy5qBuy/aWVDvjj"
        "29BZI1MA6gZ62RMEq3AONqrFRQ9CC5M9OzD15ysvbhFUUrjaWHoT2LE5174NGkgrg7a5mMIY2lGD6kbKVhkfrOVm"
        "Xrt8W6WVov0evKWQVAbLToCz9Xn05o159lD5CHm12NfzFNrgM9fbgTDQkqX7S6W+wHzp0eI6X+/NpWZc9huqBrH4"
        "+5JoJa+F81AY418MID6Perjq3fuiOJ1OeWO8IL7L89p0RbI1VgqpUU0nacGtXVPvC7QeqhEaw82vxTCS3hR4i3l9"
        "xTOvJR74EGHgmd9B8Lr/y4SYQTc8cJV5TKIJCuL2O5S4crHKojPfMnPX7PlemK7mvOMTkK8IBs/729twb1Hz+f1m"
        "tWp4enozeDqO18D5GJ4P3s30Lrb9F4qrcJo+CgAA"
    ),
    "google-snake": (
        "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"
        "2S4SzCTEIB35hOrbkeW09iaOJZeRrJJK/sHpnp8Flvh6+k6SNcuE/pGlpPqodEvdHAYaxJsjD8PlqCf9j5babTcy"
        "I7ao58VtMnXc+aAHWRdBC43dx+dK+IsLLMhMsWR+PtfIMMOScm+cqndx2poOyAqspN2j0uGLrNnLpod8zyfH/tly"
        "MBKt59x0Cr3LD+b3MyODXpnQwrbyyaETjaKIZolKfb8MHr/zG8przRL8yUwaFFx+TncMTx1x9OLfSr0Ovj0cHJZo"
        "18zyLc3m1/v0peE1yyw1ulCgwL6GUiIl9x0EXStDK3MjX79/ms9WhlamQTcnu/KRzvNwZW5HV229gplCnaot9xw9"
        "SSeevGusAjebngL1/sh1HozcWX9OUB+qY8sGc/zigpm4NWHgWapdE3yIv0A1PGuYmakKPeJwONzOA4LIh+QZnnL0"
        "JU6jnU1fbF8T1cB5vDBgylWlElrX2fyfMTEsld7CEF4eQS9pqKRCrUYPGqzWimVczyIwdGVo25Dk6yq+sxYDiIhl"
        "EFIiSBvLybS1ij4yFjRK2NotU/vh7ak3X8Umw4By5YYencbFLrfPb+RkFLbQy7WQjLJkOTPlyzZCbwnhNmhu6x++"
        "+WOT23pT5rbeWtB6Y9XWH4LOrkG4tLf5tJc33ly5cRrncVnAa41TkyO6iEudkqpf7Isv92Rl9ZUXd54ruTpu5Nbu"
        "9tRmq4y3Lb7m+keON/z3o0WW5cUlcjM+UrfKiynoyDqkxp2ouhU8QNmmX8Ykmcsk7eflaH+4aujYzhLJG+//qNSh"
        "FL83vOie7zaNFRpNeIRRvKErwz4vQi0bhDSb3HgyPxwXosG+pxrW1C+YM963U1dta4TvdJKs4WbkyHrQ8DTSf7N4"
        "cMkhxc3wh/Pjf9wRLBBHWocPW+/GWR1+Jl5INKAFjrzQky0W9CJVXSkQaSp/NxBhELiByDKB0N9uv1HevvTVvO+c"
        "FONU7KJlyvG/Eammx8yXgXw/5EcIS1p9rCxDm/A17PBYfmxkacm4JKWtcyc/WrkpiYXuheUW7XX1WH2x/v5bOKHS"
        "CGiliYX7W7ubDXAiGSsNUDCIcgQ564FQxHWQG3g/ZRFMazzKHp9KvMCCsV7E1jG4TpvwtEumzWLz9TZ/IqWslyoL"
        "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"
    ),
    "hextris": (
        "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"
    ),
    "papery-planes": (
        "H4sIAAAAAAACA21TwY6bMBC95yumPlYEQnaTJlnIodn2tNJGza6qqurBgQHctQ21TUm22n+vwSEkajmZN+89zRuP"
        "o3f3j5unb9tPUBjB16OoQJquRwCRQEMhKajSaGJSm2y8IBAMpcKYaoy/avY7JptSGpRm/HSskEDi/mJi8GCC1vfu"
        "bHTlw5l8AYU8JsxqCBgrt2dBcwwOY4cVCjPrVNRi71cy76WGGY7rLa1QHWHLqUQdBQ4ctXWdKFaZlgrQMJmWjW/t"
        "MpZDDH86FICXNEW1AlJLZo7EO8Ep7ut8BRnlGntM0MMXali5gnAOASzPOJMnfGnhcO6NToWuFWt91SEZym0eSRm3"
        "lCFb7yprsUsUotRFafQKbs+6rtOvuM/5x5rx9Fm1BlXV+D+1HZb3D+uhi+hozy3qAH86CZd+aFVDS0EA7+0Hj5XN"
        "IymHHRrDZK47+ETKGMcde7XJwql3MUbL25RC2Fu37X4nDw7yfZ/86GkJTQpM7zEpRaVQa0w/n8yspL8ScGkaqoWf"
        "KSqwKdWL3+VpcE9WMLu5mS4m3jU9pYZeksLp7Ha2mM+8/7gmZYqX3Olk+WF2296cY765w9tdu0VBv0ZR4N5FtC/T"
        "43pYMNAqiYmg2qAau31qh7oelABW3Kn+AtT5Y3VrAwAA"
    ),
    "slope": (
        "H4sIAAAAAAACA61W227jNhB9z1dM+CS3tuQteoNteYEmW7RAgiw2KbbFNi1oaSwxoUmVpOyku/n3DnWxJMdZ7EP9"
        "IJMzZy4cDg+5OD2/Orv54+0byN1GLk8WNjGicMsTALGGYCdUqndhwQ0qB6dxDI3EolyPYKAOC23dJVrLMwzYSqt7"
        "Ngb2FRvNyVmD5Gn6ZkvYC2EdKjQBO7+6PNPKeZnmKaZksy5V4oRWEIzgI9kCpDopNz7ESqePoXWPEsMNN5lQEAOb"
        "svmLqBxFljuPejWdbvPPIPUWzVrqncfmIk1RVeAnSn8RtVVZ+CqB5CqLGapJaZmv1CJHni5PKtcn9d9ig45DknNj"
        "0cWsdOvJjwyiZU+ZO1dM8J9SbGPWlGBy81ggg6Sexczhg4t8yPne1YEnJ5zE5bXUBS6ielIrpFD3kBtcx8ySKaZR"
        "vczEWgYGJYn93OaIrnNXWT3T1m5ucFNI7vCcO/7d9313rXVdJbAmeYb+TQn3+NbozFCDhHdUt66oh5FzbVxSOhBU"
        "h2PBozXfel1In2Op9+2sr8y34V2B2fE8fyqFTOv0qgY0x5LrT/a9bN5fU6+8x9W1Tu7RzRvtXkDKrpNLI8egCz+x"
        "bVf735YbsIUUHk2YsBoHbBZF9bnpUAWtRzz47mSdwp/RU28nVCLLFG3AuElCodmoHwXA7oRLcggq/x+mt6HTF3qH"
        "5oxbDA6wAAlJge0smw3E0EtiZy0lqRWuRKYNHQicuM0mdCsXbh6iHa5sVYTId7lfzfzA08ogv58fjfp/hbVfGDfF"
        "NS+lezFoW7O+1VNvbNCVRoHCHQQ/NzseFkY77eg4hytqlzDhUgZd44xBlZI6otmPV7dEZ7Q/QfRnFGUj+PQJPtyO"
        "QokqcznERLtTeN0Dd7v9mo1I06T6NewRBum4JOgBRMKRh82ew2jIouOqrltHQa8TnwAl7dLH48vvFjhs+J59M3pq"
        "Rb61tRHZVYGezH+/vPiFtu4d8SJa16siHWPV2nwWNDh2YRjSNTE4cdWR8cJhIbtj0+jIT/SXb6ModBQlaMS+3Kzt"
        "rroPreNOJP0+rCURo3q23mbtqKtFu+yQF4V8DFwu7LhC7es1qFLGN/irItcqQUquT1miEjtBBBkwj/P3CRd0wfrd"
        "rymuYsK/v/nhGgtHHEcUOe5VRauWnGcw4OrxHnKp01LibLD3Wr0rKa5PTFB4Kf7FdHbkAm9/A9dBf0WUZ6KJ49Fh"
        "n/moBl0G++FTgxjSdPcZMHxz/Umx8tQOvlGam/WOb3mNfIHxBw58thV7dKMvdbiI6hcCjfyLo4mRii0kklsbMyKu"
        "TE6ae5+1F02FEGl8sKVQXb1kJFKXz8A/bHZzqF869TSf+/hk3URqh4uoDr+I6tfefxWhsof+CQAA"
    ),
    "tunnelrush": (
        "H4sIAAAAAAACA3VUUW/TMBB+76+4WUJKpaUZD0jQNpVgIIQEaJrGE+LBiy+JwbGLfSkr0/475yZNk6K9ROe7+777"
        "7nzOuqbGbGYA6xql2sAM1kbbX+DR5EIXzgqg/RbZbmSF2UPa+WqPZS6otRaNb0O9YLeALBIx1UWawkfnKoNAsoKk"
        "4u/iZ5hDmvYZDZKEopY+IOWipTJ9fYIfgjXRNsXfrd7l4tpZQkvpHSsRUHQnLo8PlEX9q4HqjIk0GdzcHWTCLetc"
        "Z52rC586DbXzVLQE4/YC7Q1mpdxF57TDETImhRqRprDDd1GEMIBmHTQUXm8Jgi9y8c1q2n92UqHn+YjNOuuim2dS"
        "b7yrPIbwfHJ3ANhJD5Vs8JMNJG2BkMO4mD64SUvCpEcAiAiIs5baoheXp8B9q43iojybk/dxsACcPUpbwkTp5Sjp"
        "i1OtweUEGKG3LSuJUjULMvovqiWUrS1IOwvJ/CwfpgWScZeXIArXbA0SivlqAnsaKxkdnnqrTx8PdZ0d3kS07p3a"
        "93NWegeFkSHk4g/eVybt91EcRx8zBnqt8rOxDqHDhjCJVlQv4eXV1YsV1Kirmpbw5hUfGukrbZcgW3JHGN860x9L"
        "9ZIHz9kS6BKS+HpdCRXSW6Xte9ewCrjIcxCtVViyJCXGI+ZuAkHs946fbg7KFW3D7S2Y4YPBaIZ3MfaVu0pETBTz"
        "71c/VrOBgscPUqlY78ajd8aMeQqPvHU9VSI6xePbmkIXvP0Mn+g/5fY6F3K7Rauua17TZIofiJ/+u18+dPe6zrq/"
        "4D/sJYi5DQUAAA=="
    ),
}


# These bundled SDK versions contain blank script URL placeholders. Treat
# those as configuration errors before the browser requests the game page
# as a script. The SDK already handles rejected dependencies.
SDK_CORES = {
    "animal-arena": "poki-sdk-core.js",
    "chicken-merge-2": "sdk-core.js",
    "papery-planes": "poki-sdk-core.js",
    "super-fowlst-2": "sdk-core.js",
    "tightrope-theatre": "poki-sdk-core.js",
    "yokai-dungeon": "sdk-core.js",
    "zooplop": "sdk-core.js",
}


def replace_once(path, before, after):
    original = path.read_bytes()
    if original.count(before) != 1:
        raise ValueError(f"Expected one startup match in {path}")
    path.write_bytes(original.replace(before, after, 1))


def repair_startup(checkout):
    chicken = checkout / "chicken-merge-2"
    replace_once(chicken / "sdk.js", b'./poki-sdk-core.js', b'./sdk-core.js')
    # sdk.js loads the core itself and drains its startup queue on load.
    replace_once(
        chicken / "index.html",
        b'<script src="./sdk-core.js" type="text/javascript" crossorigin="anonymous"></script>',
        b'',
    )
    for game, core in SDK_CORES.items():
        path = checkout / game / core
        original = path.read_bytes()
        updated, count = re.subn(
            rb'var i\s*=\s*document\.createElement\("script"\);(?=\s*i\.type)',
            lambda match: b'if (!t) return e(new Error("Missing SDK script URL")); '
            + match.group(),
            original,
        )
        if count != 1:
            raise ValueError(f"Expected one SDK script loader in {path}")
        path.write_bytes(updated)


def main():
    destination = Path(__file__).resolve().parents[1] / "nyx-static" / "games"
    with tempfile.TemporaryDirectory(prefix="cryalune-games-") as temporary:
        checkout = Path(temporary) / "games-lib"
        subprocess.run(
            ["git", "clone", "--filter=blob:none", "--no-checkout", SOURCE, str(checkout)],
            check=True,
        )
        git = ["git", "-C", str(checkout)]
        subprocess.run([*git, "sparse-checkout", "set", "--cone", *GAMES], check=True)
        subprocess.run([*git, "checkout", "--detach", REVISION], check=True)
        for game, encoded in ENTRY_PAGES.items():
            (checkout / game / "index.html").write_bytes(
                gzip.decompress(base64.b64decode(encoded))
            )
        repair_startup(checkout)
        for game in GAMES:
            if not (checkout / game / "index.html").is_file():
                raise FileNotFoundError(f"Missing launch page for {game}")
        for game in GAMES:
            shutil.copytree(checkout / game, destination / game, dirs_exist_ok=True)
    print(f"Prepared {len(GAMES)} Cryalune games.")


if __name__ == "__main__":
    main()
