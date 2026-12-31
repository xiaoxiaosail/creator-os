-- test_fixture | P0-S1 测试数据（仅测试数据，不是业务代码）
-- test_fixture | 生成器: team/W8-测试与质量工程师/fixtures/generate-fixtures.mjs（确定性输出，请勿手改；改动请改脚本后重新生成）
-- test_fixture | 用途: 仅导入临时/测试 SQLite 库；禁止导入真实数据库；不修改 0112_seed_default_data.sql
-- test_fixture | fixture_version=1.0.0 kind=reference records=8
-- test_fixture | 说明: 基础引用数据：users（test_fixture owner）、platforms（6 平台）、creator_accounts（默认账号）
-- test_fixture | table=users rows=1
INSERT INTO users (id, username, display_name, email, status, created_at, updated_at) VALUES ('8e2823f1-c0ad-45d3-a06a-ca349c422d3b', 'test_fixture_owner', '[test_fixture] 本地测试用户', NULL, 'active', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'); -- test_fixture
-- test_fixture | table=platforms rows=6
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('ad8eebcf-9cbb-4296-af20-1b4b7f681363', 'test_fixture_douyin', '[test_fixture] 抖音', 'short_video', 'active'); -- test_fixture
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('ef15c7d9-bd41-4bbb-951e-91cecb3c2ff0', 'test_fixture_xiaohongshu', '[test_fixture] 小红书', 'social_content', 'active'); -- test_fixture
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('664acfe1-2001-4711-a33b-1fe372ff062a', 'test_fixture_wechat_channels', '[test_fixture] 视频号', 'short_video', 'active'); -- test_fixture
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('8d233107-fd70-4413-9148-0b6b69a3e71b', 'test_fixture_bilibili', '[test_fixture] 哔哩哔哩', 'video', 'active'); -- test_fixture
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('c180a905-3ec2-422f-a337-2842e1337bd2', 'test_fixture_kuaishou', '[test_fixture] 快手', 'short_video', 'active'); -- test_fixture
INSERT INTO platforms (id, platform_code, platform_name, platform_type, status) VALUES ('95ca1180-f9cc-4678-8897-012fad9068bc', 'test_fixture_wechat_official', '[test_fixture] 公众号', 'article', 'active'); -- test_fixture
-- test_fixture | table=creator_accounts rows=1
INSERT INTO creator_accounts (id, name, platform_id, account_identifier, account_type, description, status, created_at, updated_at) VALUES ('0c87dcf0-3ee4-43e3-a755-ae156d14e67b', '[test_fixture] 默认账号', 'ad8eebcf-9cbb-4296-af20-1b4b7f681363', 'test_fixture_local-default', 'creator', '[test_fixture] 仅用于 P0-S1 测试，不是真实账号', 'active', '2026-01-01T00:00:00Z', '2026-01-01T00:00:00Z'); -- test_fixture
-- test_fixture | end of test_fixture_reference.sql
